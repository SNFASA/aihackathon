// SPDX-License-Identifier: Apache-2.0
/* ShopCheck capture controller: the officer picks an inspection area and a
 * severity, records the finding, and sees a confirmation (red when critical).
 * Same controller on device and in the GSP simulator. */

#include "app_hello.h"

#include <stdio.h>
#include <stdlib.h>

#include "bundle_gsp.h"

enum { AREA_NONE = -1, AREA_LICENCE, AREA_HYGIENE, AREA_SIGNBOARD, AREA_COUNT };
enum { SEV_NONE = -1, SEV_LOW, SEV_MEDIUM, SEV_HIGH, SEV_CRITICAL, SEV_COUNT };

#define CONFIRM_TIMEOUT_MS 3000
#define TEXT_LEN 48

static const char *const AREA_NAME[AREA_COUNT] = {"Licence", "Hygiene", "Signboard"};
static const char *const SEV_NAME[SEV_COUNT] = {"Low", "Medium", "High", "Critical"};

typedef esp_gsp_err_t (*set_visible_fn)(esp_gsp_handle_t, bool);
static const set_visible_fn AREA_ON[AREA_COUNT] = {
    gsp_hello_area_licence_on_set_visible,
    gsp_hello_area_hygiene_on_set_visible,
    gsp_hello_area_signboard_on_set_visible,
};
static const set_visible_fn SEV_ON[SEV_COUNT] = {
    gsp_hello_sev_low_on_set_visible,
    gsp_hello_sev_medium_on_set_visible,
    gsp_hello_sev_high_on_set_visible,
    gsp_hello_sev_critical_on_set_visible,
};

/* Single owner: only GSP event/timer callbacks on the UI loop mutate this. */
struct app_hello {
    esp_gsp_handle_t ui;
    int area;
    int severity;
    uint32_t findings;
    uint32_t critical;
    void *confirm_timer;
    esp_gsp_err_t last_error;
};

static void remember_error(struct app_hello *state, esp_gsp_err_t err)
{
    if (err != ESP_GSP_OK) {
        state->last_error = err;
    }
}

static void show_summary(struct app_hello *state)
{
    char text[TEXT_LEN];
    snprintf(text, sizeof(text), "%u findings | %u crit", (unsigned)state->findings,
             (unsigned)state->critical);
    remember_error(state, gsp_hello_summary_set_text(state->ui, text));
}

static void select_area(struct app_hello *state, int area)
{
    state->area = area;
    for (int i = 0; i < AREA_COUNT; ++i) {
        remember_error(state, AREA_ON[i](state->ui, i == area));
    }
}

static void select_severity(struct app_hello *state, int severity)
{
    state->severity = severity;
    for (int i = 0; i < SEV_COUNT; ++i) {
        remember_error(state, SEV_ON[i](state->ui, i == severity));
    }
}

static void hide_confirmation(struct app_hello *state)
{
    if (state->confirm_timer) {
        const esp_gsp_err_t err = esp_gsp_timer_delete(state->ui, state->confirm_timer);
        remember_error(state, err);
        if (err != ESP_GSP_OK) {
            return; /* keep the overlay coherent; a later tick retries */
        }
        state->confirm_timer = NULL;
    }
    remember_error(state, gsp_hello_confirm_set_visible(state->ui, false));
    select_area(state, AREA_NONE);
    select_severity(state, SEV_NONE);
}

static void confirm_tick(esp_gsp_handle_t ui, void *ctx)
{
    (void)ui;
    hide_confirmation(ctx);
}

static void record_finding(struct app_hello *state)
{
    char text[TEXT_LEN];
    if (state->area == AREA_NONE || state->severity == SEV_NONE) {
        remember_error(state, gsp_hello_hint_set_text(state->ui, "Pick an area and a severity first"));
        return;
    }
    const bool critical = state->severity == SEV_CRITICAL;
    state->findings++;
    if (critical) {
        state->critical++;
    }

    snprintf(text, sizeof(text), "Finding #%u recorded", (unsigned)state->findings);
    remember_error(state, gsp_hello_confirm_title_set_text(state->ui, text));
    remember_error(state, gsp_hello_confirm_sev_set_text(state->ui, SEV_NAME[state->severity]));
    remember_error(state, gsp_hello_confirm_area_set_text(state->ui, AREA_NAME[state->area]));
    remember_error(state, gsp_hello_confirm_crit_set_visible(state->ui, critical));
    remember_error(state, gsp_hello_confirm_flag_set_visible(state->ui, critical));
    remember_error(state, gsp_hello_confirm_set_visible(state->ui, true));

    snprintf(text, sizeof(text), "Last: #%u %s - %s", (unsigned)state->findings,
             AREA_NAME[state->area], SEV_NAME[state->severity]);
    remember_error(state, gsp_hello_hint_set_text(state->ui, text));
    show_summary(state);

    /* Auto-return to capture; a timer failure only means the officer taps Next. */
    if (!state->confirm_timer) {
        state->confirm_timer = esp_gsp_timer_create(state->ui, CONFIRM_TIMEOUT_MS, confirm_tick, state);
        if (!state->confirm_timer) {
            remember_error(state, ESP_GSP_ERR_NO_MEM);
        }
    }
}

static void on_event(esp_gsp_handle_t ui, const esp_gsp_event_t *event, void *ctx)
{
    (void)ui;
    struct app_hello *state = ctx;
    if (gsp_hello_event_is_next_finding(event)) {
        hide_confirmation(state);
    } else if (state->confirm_timer) {
        return; /* overlay is up: ignore taps that fall through to the capture screen */
    } else if (gsp_hello_event_is_area_licence(event)) {
        select_area(state, AREA_LICENCE);
    } else if (gsp_hello_event_is_area_hygiene(event)) {
        select_area(state, AREA_HYGIENE);
    } else if (gsp_hello_event_is_area_signboard(event)) {
        select_area(state, AREA_SIGNBOARD);
    } else if (gsp_hello_event_is_sev_low(event)) {
        select_severity(state, SEV_LOW);
    } else if (gsp_hello_event_is_sev_medium(event)) {
        select_severity(state, SEV_MEDIUM);
    } else if (gsp_hello_event_is_sev_high(event)) {
        select_severity(state, SEV_HIGH);
    } else if (gsp_hello_event_is_sev_critical(event)) {
        select_severity(state, SEV_CRITICAL);
    } else if (gsp_hello_event_is_record(event)) {
        record_finding(state);
    }
}

esp_gsp_err_t app_hello_create(esp_gsp_handle_t ui, app_hello_handle_t *out_handle)
{
    if (!out_handle) {
        return ESP_GSP_ERR_INVALID_ARG;
    }
    *out_handle = NULL;
    if (!ui) {
        return ESP_GSP_ERR_INVALID_ARG;
    }
    struct app_hello *state = calloc(1, sizeof(*state));
    if (!state) {
        return ESP_GSP_ERR_NO_MEM;
    }
    state->ui = ui;
    select_area(state, AREA_NONE);
    select_severity(state, SEV_NONE);
    remember_error(state, gsp_hello_confirm_set_visible(ui, false));
    remember_error(state, gsp_hello_hint_set_text(ui, "Pick an area and a severity"));
    show_summary(state);
    esp_gsp_err_t err = state->last_error;
    if (err == ESP_GSP_OK) {
        /* Publish only a fully initialized context; dispatch may start now. */
        err = esp_gsp_on_event(ui, on_event, state);
    }
    if (err != ESP_GSP_OK) {
        free(state);
        return err;
    }
    *out_handle = state;
    return ESP_GSP_OK;
}

esp_gsp_err_t app_hello_read(app_hello_handle_t handle, app_hello_snapshot_t *out_snapshot)
{
    if (!handle || !out_snapshot) {
        return ESP_GSP_ERR_INVALID_ARG;
    }
    *out_snapshot = (app_hello_snapshot_t) {
        .findings = handle->findings,
        .critical = handle->critical,
        .last_error = handle->last_error,
    };
    return ESP_GSP_OK;
}

esp_gsp_err_t app_hello_destroy(app_hello_handle_t *handle)
{
    if (!handle) {
        return ESP_GSP_ERR_INVALID_ARG;
    }
    struct app_hello *state = *handle;
    if (!state) {
        return ESP_GSP_OK;
    }
    esp_gsp_err_t err = esp_gsp_on_event(state->ui, NULL, NULL);
    if (err != ESP_GSP_OK) {
        return err;
    }
    if (state->confirm_timer) {
        err = esp_gsp_timer_delete(state->ui, state->confirm_timer);
        if (err != ESP_GSP_OK) {
            return err;
        }
    }
    free(state);
    *handle = NULL;
    return ESP_GSP_OK;
}
