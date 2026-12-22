import { v2 as cloudinary } from 'cloudinary';

if (process.env.CLOUDINARY_URL) cloudinary.config({ secure: true });
else cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const cloudinaryConfigured = () => Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET));

export function uploadSermon(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ resource_type: 'video', folder: 'pentecost-feyiase/sermons', use_filename: true, unique_filename: true }, (error, result) => error ? reject(error) : resolve(result));
    stream.end(buffer);
  });
}

export function sermonThumbnail(publicId) {
  return cloudinary.url(publicId, { resource_type: 'video', format: 'jpg', transformation: [{ start_offset: '0' }, { width: 900, height: 506, crop: 'fill', gravity: 'center' }, { quality: 'auto' }] });
}

export default cloudinary;
