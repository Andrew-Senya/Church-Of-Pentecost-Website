import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

if (process.env.CLOUDINARY_URL) cloudinary.config({ secure: true });
else cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const cloudinaryConfigured = () => Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET));

function uploadBuffer(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => error ? reject(error) : resolve(result));
    stream.on('error', reject);
    stream.end(buffer);
  });
}

export function uploadSermon(buffer) {
  return uploadBuffer(buffer, { resource_type: 'video', folder: 'pentecost-feyiase/sermons', use_filename: true, unique_filename: true });
}

export async function uploadSermonDownload(file, filename) {
  const extension = filename.split('.').at(-1);
  const resourceType = ['pdf', 'docx'].includes(extension) ? 'raw' : 'video';
  const result = await uploadBuffer(file.buffer, {
    resource_type: resourceType,
    type: 'authenticated',
    folder: 'pentecost-feyiase/sermon-downloads',
    public_id: randomUUID() + (resourceType === 'raw' ? `.${extension}` : ''),
    overwrite: false,
  });
  return {
    filename,
    publicId: result.public_id,
    resourceType,
    format: resourceType === 'video' ? result.format || extension : undefined,
  };
}

export function sermonDownloadUrl(download) {
  return cloudinary.utils.private_download_url(download.publicId, download.format, {
    resource_type: download.resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
}

export function sermonThumbnail(publicId) {
  return cloudinary.url(publicId, { resource_type: 'video', format: 'jpg', transformation: [{ start_offset: '0' }, { width: 900, height: 506, crop: 'fill', gravity: 'center' }, { quality: 'auto' }] });
}

export default cloudinary;
