import { requireOptionalNativeModule } from 'expo';

export type PhotoLabel = { name: string; score: number };

export type Face = {
  /** 112 x 112 RGBA pixels with the eyes and the mouth always in the same places. */
  pixels: Uint8Array;
  /** Middle and size of the face in the photo, 0..1 from the top left. */
  x: number; y: number; size: number;
  /** How far, in those pixels, eyes and mouth are from where a face has them. */
  misfit: number;
  /** Degrees the head is turned sideways. */
  turn: number;
};

type PhotoEngineModule = {
  /** The faces in a photo that are large enough to recognise. */
  facesAsync(assetId: string): Promise<Face[]>;
  /** What the phone's own image recognition sees in a photo. Needs no network. */
  labelAsync(assetId: string): Promise<PhotoLabel[]>;
  /** RGBA pixels of a photo, or of a video's poster frame, cropped to fill `width` x `height`. */
  pixelsAsync(assetId: string, width: number, height: number): Promise<Uint8Array>;
  /** Keeps a file or folder out of the iCloud backup. iOS only. */
  skipBackup?(path: string): void;
};

/** Null where the installed build does not contain the module. */
export default requireOptionalNativeModule<PhotoEngineModule>('PhotoEngine');
