import { ClamAvService } from '../src/services/clamAvService';
import { MinioStorageService } from '../src/services/minioStorageService';

// Synthetic live test, no production data. Run inside app network:
// npx tsx scripts/live-clamav-minio-test.ts
async function main() {
  const clean = Buffer.from('%PDF-1.4\n% synthetic night-shift test\n');
  const scan = await ClamAvService.scanBuffer(clean);
  if (scan.status !== 'CLEAN') throw new Error('clean scan not CLEAN');
  console.log('PASS live ClamAV clean synthetic file');

  const eicar = Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*');
  let rejected = false;
  try { await ClamAvService.scanBuffer(eicar); } catch { rejected = true; }
  if (!rejected) throw new Error('EICAR was not rejected');
  console.log('PASS live ClamAV EICAR rejected fail-closed');

  const up = await MinioStorageService.uploadPdf(clean, 'night-shift-synthetic.pdf');
  console.log(`PASS live MinIO upload bucket=${up.bucket} key=${up.objectKey} sha256=${up.fileHash}`);
  const got = await MinioStorageService.getObjectStream(up.bucket, up.objectKey);
  if (!got.stream || got.contentLength !== clean.length) throw new Error('MinIO readback mismatch');
  console.log('PASS live MinIO readback size matches');
  await MinioStorageService.deleteObject(up.bucket, up.objectKey);
  let gone = false;
  try { await MinioStorageService.getObjectStream(up.bucket, up.objectKey); } catch { gone = true; }
  if (!gone) throw new Error('MinIO object still readable after delete');
  console.log('PASS live MinIO delete verified');
}
main().catch((e) => { console.error('FAIL live ClamAV/MinIO', e?.message || e); process.exit(1); });
