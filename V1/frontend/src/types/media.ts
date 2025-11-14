export type AssetStatus = 'pending' | 'uploading' | 'uploaded' | 'error';

export type SerializableAsset = {
  id: string;
  url: string;
  remoteUrl?: string | null;
  originalFileName?: string;
  fileSize?: number | null;
  publicId?: string | null;
};

export type UploadAsset = SerializableAsset & {
  file?: File;
  status: AssetStatus;
};

export const serializeAsset = (asset: UploadAsset): SerializableAsset => ({
  id: asset.id,
  url: asset.remoteUrl || asset.url,
  remoteUrl: asset.remoteUrl || null,
  originalFileName: asset.originalFileName,
  fileSize: asset.file?.size ?? asset.fileSize ?? null,
  publicId: asset.publicId ?? null,
});

export const hydrateAssets = (assets: SerializableAsset[] | null | undefined): UploadAsset[] => {
  if (!Array.isArray(assets)) {
    return [];
  }
  return assets.map((asset) => ({
    ...asset,
    url: asset.url || asset.remoteUrl || '',
    remoteUrl: asset.remoteUrl ?? asset.url ?? null,
    status: 'uploaded' as AssetStatus,
  }));
};
