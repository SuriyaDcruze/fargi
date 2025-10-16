import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";
import {
  ObjectAclPolicy,
  ObjectPermission,
  canAccessObject,
  getObjectAclPolicy,
  setObjectAclPolicy,
} from "./objectAcl";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

// The object storage client is used to interact with the object storage service.
export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

// The object storage service is used to interact with the object storage service.
export class ObjectStorageService {
  constructor() {}

  // Gets the public object search paths.
  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  // Gets the private object directory.
  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  // Gets the upload URL for an object entity.
  async getObjectEntityUploadURL(): Promise<string> {
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const objectId = randomUUID();
    const fullPath = `${privateObjectDir}/uploads/${objectId}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with TTL
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  // Upload Excel file to object storage
  async uploadExcelFile(buffer: Buffer, filename: string): Promise<string> {
    const privateDir = this.getPrivateObjectDir();
    const objectId = randomUUID();
    const objectPath = `${privateDir}/excel-imports/${objectId}/${filename}`;
    
    // Parse the path to get bucket and object name
    const { bucketName, objectName } = parseObjectPath(objectPath);
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    // Upload the file
    await file.save(buffer, {
      metadata: {
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        originalName: filename,
        uploadedAt: new Date().toISOString()
      }
    });
    
    // Return the full path for storage
    return objectPath;
  }

  // Download file from object storage
  async downloadFile(storageKey: string): Promise<Buffer | null> {
    try {
      // Parse the path to get bucket and object name
      const { bucketName, objectName } = parseObjectPath(storageKey);
      
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      
      // Download the file
      const [buffer] = await file.download();
      
      return buffer;
    } catch (error) {
      console.error('Error downloading file from object storage:', error);
      return null;
    }
  }

  // Download Excel file from object storage with fallback support
  async downloadExcelFile(objectPath: string, res: Response): Promise<void> {
    try {
      console.log(`🔍 DOWNLOAD: Attempting to download from path: ${objectPath}`);
      
      let bucketName: string;
      let objectName: string;
      let file: any;
      
      // Check if this is a fallback pattern first (starts with "carbon-farming/imports")
      if (objectPath.startsWith('carbon-farming/imports/')) {
        console.log(`⚠️ DOWNLOAD: Detected fallback pattern, using smart search...`);
        
        // This is a fallback pattern like "carbon-farming/imports/PROJECT/BATCH/file.xlsx"
        // We need to search for the file in the excel-imports directory
        const privateDir = this.getPrivateObjectDir();
        const fileName = objectPath.split('/').pop() || 'unknown.xlsx';
        
        console.log(`🔍 DOWNLOAD: Searching for file "${fileName}" in excel-imports directory...`);
        
        // Parse the private directory to get bucket
        const privateParsed = parseObjectPath(privateDir);
        bucketName = privateParsed.bucketName;
        
        const bucket = objectStorageClient.bucket(bucketName);
        
        // List all files in excel-imports directory to find our file
        const prefix = `${privateParsed.objectName}/excel-imports/`;
        const [files] = await bucket.getFiles({ prefix });
        
        console.log(`🔍 DOWNLOAD: Found ${files.length} files in excel-imports directory`);
        console.log(`🔍 DOWNLOAD: Available files:`, files.map(f => f.name).slice(0, 5));
        console.log(`🔍 DOWNLOAD: Looking for file ending with: /${fileName}`);
        
        // Find the file with matching name (exact match or similar name)
        console.log(`🔍 DOWNLOAD: Looking for exact match: /${fileName}`);
        let matchingFile = files.find(f => f.name.endsWith(`/${fileName}`));
        
        if (!matchingFile) {
          // Try to find file with similar name (case insensitive, .xlsx vs .xls)
          const baseFileName = fileName.toLowerCase().replace(/\.(xlsx|xls)$/i, '');
          console.log(`🔍 DOWNLOAD: Trying fuzzy match for base name: ${baseFileName}`);
          matchingFile = files.find(f => {
            const fName = f.name.split('/').pop()?.toLowerCase() || '';
            return fName.replace(/\.(xlsx|xls)$/i, '').includes(baseFileName.substring(0, 10));
          });
        }
        
        if (!matchingFile) {
          console.log(`❌ DOWNLOAD: File "${fileName}" not found even with fuzzy matching`);
          console.log(`🔍 DOWNLOAD: Available filenames:`, files.map(f => f.name.split('/').pop()).slice(0, 10));
          throw new ObjectNotFoundError();
        }
        
        file = matchingFile;
        objectName = matchingFile.name;
        console.log(`✅ DOWNLOAD: Found file via fallback search: ${objectName}`);
        
      } else {
        // Try parsing as a proper object storage path
        try {
          const parsed = parseObjectPath(objectPath);
          bucketName = parsed.bucketName;
          objectName = parsed.objectName;
          
          const bucket = objectStorageClient.bucket(bucketName);
          file = bucket.file(objectName);
          
          console.log(`✅ DOWNLOAD: Parsed as object storage path - bucket: ${bucketName}, object: ${objectName}`);
        } catch (parseError) {
          console.log(`❌ DOWNLOAD: Failed to parse object path: ${parseError}`);
          throw new ObjectNotFoundError();
        }
      }
      
      // Check if file exists
      const [exists] = await file.exists();
      if (!exists) {
        console.log(`❌ DOWNLOAD: File does not exist: ${objectName}`);
        throw new ObjectNotFoundError();
      }
      
      // Get file metadata
      const [metadata] = await file.getMetadata();
      
      // Set appropriate headers
      res.set({
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${metadata.metadata?.originalName || 'excel-import.xlsx'}"`,
        "Content-Length": metadata.size,
      });
      
      // Stream the file to the response
      const stream = file.createReadStream();
      
      stream.on("error", (err: Error) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });
      
      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading Excel file:", error);
      if (error instanceof ObjectNotFoundError) {
        res.status(404).json({ error: "Excel file not found" });
      } else if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }

  // Gets the object entity file from the object path.
  async getObjectEntityFile(objectPath: string): Promise<File> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  // Normalizes the object entity path from Google Storage URL to /objects/ format
  normalizeObjectEntityPath(rawPath: string): string {
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
  
    // Extract the path from the URL by removing query parameters and domain
    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;
  
    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }
  
    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }
  
    // Extract the entity ID from the path
    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  // Downloads an object to the response.
  async downloadObject(file: File, res: Response, cacheTtlSec: number = 3600) {
    try {
      // Get file metadata
      const [metadata] = await file.getMetadata();
      
      // Set appropriate headers
      res.set({
        "Content-Type": metadata.contentType || "application/octet-stream",
        "Content-Length": metadata.size,
        "Cache-Control": `public, max-age=${cacheTtlSec}`,
      });

      // Stream the file to the response
      const stream = file.createReadStream();

      stream.on("error", (err: Error) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
}): Promise<string> {
  const request = {
    bucket_name: bucketName,
    object_name: objectName,
    method,
    expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
  };
  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) {
    throw new Error(
      `Failed to sign object URL, errorcode: ${response.status}, ` +
        `make sure you're running on Replit`
    );
  }

  const { signed_url: signedURL } = await response.json();
  return signedURL;
}