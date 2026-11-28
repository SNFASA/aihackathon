import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const bucket = process.env.SHOPCHECK_S3_BUCKET ?? "shopcheck-evidence";
const endpoint = process.env.SHOPCHECK_S3_ENDPOINT ?? "http://localhost:9000";
const region = process.env.SHOPCHECK_S3_REGION ?? "us-east-1";
const accessKeyId = process.env.SHOPCHECK_S3_ACCESS_KEY ?? "";
const secretAccessKey = process.env.SHOPCHECK_S3_SECRET_KEY ?? "";

if (!accessKeyId || !secretAccessKey) {
  throw new Error("Private evidence storage credentials are not configured");
}

const globalStorage = globalThis as typeof globalThis & { s3?: S3Client };
export const s3 = globalStorage.s3 ?? new S3Client({
  endpoint,
  region,
  forcePathStyle: true,
  credentials: { accessKeyId, secretAccessKey },
});
if (process.env.NODE_ENV !== "production") globalStorage.s3 = s3;

let bucketSetup: Promise<void> | null = null;

async function ensureBucket() {
  if (!bucketSetup) {
    bucketSetup = (async () => {
      try {
        await s3.send(new HeadBucketCommand({ Bucket: bucket }));
      } catch {
        await s3.send(new CreateBucketCommand({ Bucket: bucket }));
      }
    })().catch((error) => {
      bucketSetup = null;
      throw error;
    });
  }
  return bucketSetup;
}

export async function putEvidenceObject(key: string, bytes: Buffer, mimeType: string) {
  await ensureBucket();
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: bytes,
    ContentLength: bytes.byteLength,
    ContentType: mimeType,
    CacheControl: "private, no-store",
  }));
}

export async function getEvidenceObject(key: string) {
  await ensureBucket();
  return s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
}

export async function deleteEvidenceObject(key: string) {
  await ensureBucket();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
