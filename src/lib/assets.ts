const endpoint = 'https://fra.cloud.appwrite.io/v1'
const projectId = '6a633392001080d36020'
const bucketId = 'app-assets'
const fileUrl = (fileId: string) => `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${projectId}`

export const appIcons = {
  favicon: fileUrl('favicon-32'),
  appleTouch: fileUrl('apple-touch-180'),
  small: fileUrl('icon-192'),
  large: fileUrl('icon-512'),
  maskable: fileUrl('icon-maskable-512'),
  source: fileUrl('icon-source-1024'),
} as const
