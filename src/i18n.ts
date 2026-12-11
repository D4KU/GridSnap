import type { SplitMode } from './types'

export const locale = navigator.language.startsWith('zh') ? 'zh' : 'en'
const zh = locale === 'zh'
const traditionalChinese = /^zh-(hant|tw|hk|mo)(-|$)/i.test(navigator.language)

function saveToPhotosHint(count: number): string {
  if (traditionalChinese) {
    const action = count === 1 ? '儲存影像' : `儲存 ${count} 張影像`
    return `在系統選單點「${action}」（向下箭頭圖示），即可存到「照片」。沒看到時，請往下捲動或點「查看更多」。`
  }
  if (zh) {
    const action = count === 1 ? '存储图像' : `存储 ${count} 张图像`
    return `在系统菜单点「${action}」（向下箭头图标），即可保存到相册。没看到时，请向下滚动或点「查看更多」。`
  }
  const action = count === 1 ? 'Save Image' : `Save ${count} Images`
  return `Tap “${action}” (the down-arrow icon) to save to Photos. If it’s hidden, scroll down or tap “View More”.`
}

export const t = {
  headline: zh ? '把一张照片，裁成一组。' : 'One photo.\nA perfect grid.',
  intro: zh ? '自由裁剪照片，或把它切成可直接发布的网格。' : 'Crop a single photo or split it into a grid, ready to post.',
  selectPhoto: zh ? '选择照片' : 'Choose a photo',
  changePhoto: zh ? '更换照片' : 'Change photo',
  backHome: zh ? '清除照片并返回首页' : 'Clear photo and return home',
  openingPhoto: zh ? '正在打开…' : 'Opening…',
  dropPhoto: zh ? '也可将照片拖放到这里' : 'or drop a photo here',
  imageFailed: zh ? '无法打开这张照片。请试试 JPEG、PNG 或 WebP。' : 'Could not open this photo. Try a JPEG, PNG, or WebP.',
  trySample: zh ? '试用示例照片' : 'Try the sample',
  privatePhoto: zh ? '照片只在这台设备上处理。' : 'Your photos are processed on this device.',
  preview: zh ? '裁剪预览' : 'Crop preview',
  editor: zh ? '裁剪与切图' : 'Crop & split',
  layout: zh ? '网格布局' : 'Grid layout',
  ratio: zh ? '单张比例' : 'Tile ratio',
  zoom: zh ? '缩放' : 'Zoom',
  rotateLeft: zh ? '逆时针旋转' : 'Rotate counterclockwise',
  rotateRight: zh ? '顺时针旋转' : 'Rotate clockwise',
  mirrorHorizontal: zh ? '水平镜像' : 'Mirror horizontally',
  mirrorVertical: zh ? '垂直镜像' : 'Mirror vertically',
  splitMode: zh ? '切分方式' : 'Split mode',
  splitModeHint: zh ? '照片宽度无法整除时，它如何铺满整条切图。' : 'How the photo fills the strip when its width doesn’t divide evenly.',
  splitModeLabels: {
    stretch: zh ? '拉伸' : 'Stretch',
    squeeze: zh ? '挤压' : 'Squeeze',
    left: zh ? '靠左' : 'Left',
    center: zh ? '居中' : 'Center',
    right: zh ? '靠右' : 'Right',
    trim: zh ? '裁切' : 'Clip',
  } satisfies Record<SplitMode, string>,
  stripHint: zh ? '列数按照片宽度自动计算' : 'Columns are calculated from the photo',
  saveFailed: zh ? '保存失败，请重试。' : 'Could not save the images. Try again.',
  saving: zh ? '正在保存…' : 'Saving…',
  exportComplete: zh ? '图片已生成' : 'Export complete',
  systemSaveOpen: zh ? '请在系统菜单中选择保存位置。' : 'Choose where to save in the system menu.',
  saveToPhotosHint,
  downloadStarted: (count: number) => zh
    ? count === 1 ? '已开始下载照片，请在下载列表中查看。' : `已开始下载包含 ${count} 张切图的 ZIP 压缩包。`
    : count === 1 ? 'Download started. Check your downloads.' : `ZIP download started with ${count} tiles. Check your downloads.`,
  shareCompleted: zh ? '图片已交给系统分享。' : 'Images handed off to your device.',
  saveCancelled: zh ? '已取消保存，可以再次尝试。' : 'Save cancelled. You can try again.',
  imagesOpened: zh ? '图片已打开，长按图片即可保存。' : 'Images opened. Touch and hold an image to save it.',
  exportReady: zh ? '图片已生成，点击下方按钮打开系统保存选项。' : 'Your images are ready. Continue to open the device save options.',
  finishSave: zh ? '继续保存' : 'Continue saving',
  savePhoto: zh ? '保存照片' : 'Save photo',
  saveTiles: (count: number) => zh ? `保存 ${count} 张切图` : `Save ${count} tiles`,
  steps: zh
    ? ['从相册选择照片', '选择网格和比例', '保存切图，按顺序发布']
    : ['Choose a photo from your library', 'Set the grid and aspect ratio', 'Save the tiles and post them in order'],
  share: zh ? '分享' : 'Share',
  shareTitle: zh ? '分享 GridSnap' : 'Share GridSnap',
  shareIntro: zh ? '扫码打开，或把这张卡片发给朋友。' : 'Scan to open GridSnap or send this card to a friend.',
  scan: zh ? '扫码打开 GridSnap' : 'Scan to open GridSnap',
  scanHelp: zh ? '卡片在这台手机上？可在「照片」中长按二维码，或用 Google Lens 扫描图片。' : 'Card on this phone? Touch and hold the code in Photos, or scan the image with Google Lens.',
  installTitle: zh ? '安装到主屏幕' : 'Add to your home screen',
  installSteps: [
    { platform: 'iPhone / iPad · Safari', text: zh
      ? '点「分享」→「添加到主屏幕」。如有「作为网页 App 打开」选项，请开启，再点「添加」。'
      : 'Tap Share, then Add to Home Screen. If Open as Web App appears, turn it on and tap Add.' },
    { platform: 'Android · Chrome', text: zh
      ? '点右上角菜单 →「安装并创建快捷方式」或「添加到主屏幕」→「安装」。'
      : 'Open the top-right menu. Choose Install and create shortcut or Add to home screen, then tap Install.' },
  ],
  shareCard: zh ? '分享卡片' : 'Share card',
  saveCard: zh ? '保存卡片' : 'Save card',
  preparingCard: zh ? '正在生成卡片…' : 'Preparing card…',
  retryCard: zh ? '重新生成卡片' : 'Retry card',
  cardShared: zh ? '卡片已交给系统分享。' : 'Card handed off to your device.',
  cardShareFailed: zh ? '无法打开系统分享。你可以保存卡片后发送。' : 'Could not open sharing. Save the card to send it instead.',
  cardDownloadStarted: zh ? '分享卡片已开始下载。' : 'Share card download started.',
  cardFailed: zh ? '无法生成卡片。可以重试，或直接扫描上方二维码。' : 'Could not prepare the card. Try again or scan the QR code above.',
  close: zh ? '关闭' : 'Close',
}
