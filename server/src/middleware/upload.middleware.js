
import multer from "multer";

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "application/pdf",
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new Error("Only PDF, PNG and JPEG files are allowed.")
    );
  }

  // ID card front and back must be images.
  if (
    ["idCardFront", "idCardBack"].includes(file.fieldname) &&
    file.mimetype === "application/pdf"
  ) {
    return cb(
      new Error("ID card documents must be images.")
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5,
  },
});

export const uploadKycDocuments = upload.fields([
  { name: "residentialDocument", maxCount: 1 },
  { name: "idCardFront", maxCount: 1 },
  { name: "idCardBack", maxCount: 1 },
  { name: "certificate", maxCount: 1 },
]);
