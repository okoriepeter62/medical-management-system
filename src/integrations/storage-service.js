import { Readable } from 'node:stream';
import cloudinary from '../config/cloudinary.js';

// Upload a file buffer to Cloudinary
export const uploadToCloudinary = (
  file,
  folder = 'medical-management/lab-results',
) => {
  return new Promise((resolve, reject) => {
    if (!file?.buffer) {
      return reject(new Error('No file buffer was provided.'));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
        allowed_formats: ['pdf', 'jpg', 'jpeg', 'png'],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        if (!result?.secure_url) {
          return reject(new Error('Cloudinary upload failed.'));
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          resourceType: result.resource_type,
        });
      },
    );

    Readable.from([file.buffer]).pipe(uploadStream);
  });
};
