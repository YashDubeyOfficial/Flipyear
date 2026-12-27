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

/** Something in Android's bin. */
export type Binned = { id: string; video: boolean; durationSec: number; leavesAt: number };

type PhotoEngineModule = {
  /** The faces in a photo that are large enough to recognise. */
  facesAsync(assetId: string): Promise<Face[]>;
  /** What the phone's own image recognition sees in a photo. Needs no network. */
  labelAsync(assetId: string): Promise<PhotoLabel[]>;
  /** RGBA pixels of a photo, or of a video's poster frame, cropped to fill `width` x `height`. */
  pixelsAsync(assetId: string, width: number, height: number): Promise<Uint8Array>;
  /** Keeps a file or folder out of the iCloud backup. iOS only. */
  skipBackup?(path: string): void;
  /** Saves a small picture of a photo or video as a JPEG file. iOS only. */
  keepPictureAsync?(assetId: string, path: string): Promise<void>;
  /** Those of these ids that are in the photo library. iOS only. */
  presentAsync?(assetIds: string[]): Promise<string[]>;
  /** Whether the phone has a bin that apps can use: Android 11 and later. Android only. */
  hasBin?: boolean;
  /** After Android's own question. False when the owner said no. Android only. */
  binAsync?(assetIds: string[], action: 'bin' | 'restore' | 'delete'): Promise<boolean>;
  /** Everything in the phone's bin, the newest first. Android only. */
  binnedAsync?(): Promise<Binned[]>;
  /** Name of the chosen app icon, 'default' at first. See plugins/withAppIcons.js. */
  getAppIcon?(): string;
  setAppIcon?(name: string): Promise<void>;
  /** Leaves the screen out of the list of recent apps. Android only. */
  hideFromRecents?(hide: boolean): Promise<void>;
};

/** Null where the installed build does not contain the module. */
export default requireOptionalNativeModule<PhotoEngineModule>('PhotoEngine');
