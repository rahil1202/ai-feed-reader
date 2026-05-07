declare module "expo-document-picker" {
  export type DocumentPickerAsset = {
    uri: string;
    name: string;
    mimeType?: string | null;
    size?: number;
  };

  export type DocumentPickerResult =
    | { canceled: true; assets: null }
    | { canceled: false; assets: DocumentPickerAsset[] };

  export function getDocumentAsync(options?: {
    type?: string | string[];
    multiple?: boolean;
    copyToCacheDirectory?: boolean;
  }): Promise<DocumentPickerResult>;
}
