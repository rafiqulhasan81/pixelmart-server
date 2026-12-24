
import multer from "multer";
import path from "path";

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".zip": ["application/zip", "application/x-zip-compressed"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".psd": ["image/vnd.adobe.photoshop", "application/octet-stream"],
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = allowedTypes[extension];

  if (!allowedMimeTypes || !allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new Error("Only PDF, ZIP, DOCX and PSD files are allowed.")
    );
  }

  cb(null, true);
};

const uploadProductFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

export default uploadProductFile;
