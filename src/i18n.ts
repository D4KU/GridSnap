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
  shareText: zh ? 'GridSnap · 自由裁剪照片和网格切图' : 'GridSnap · Crop photos and split them into grids',
  shareIntro: zh ? '发送应用链接，或保存二维码卡片发给朋友。' : 'Send the app link or save a QR card to pass along.',
  scan: zh ? '扫码打开 GridSnap' : 'Scan to open GridSnap',
  appLink: zh ? '应用链接' : 'App link',
  copyLink: zh ? '复制' : 'Copy',
  copied: zh ? '已复制' : 'Copied!',
  copyFailed: zh ? '请选中链接并手动复制。' : 'Select the link to copy it manually.',
  wechatCopied: zh ? '链接已复制，去微信粘贴分享' : 'Link copied — paste in WeChat to share',
  moreOptions: zh ? '系统分享' : 'Share via device',
  linkShared: zh ? '链接已交给系统分享。' : 'Link handed off to your device.',
  shareFailed: zh ? '无法打开系统分享。请复制链接。' : 'Could not open device sharing. Copy the link instead.',
  saveCard: zh ? '保存卡片' : 'Save card',
  cardDownloadStarted: zh ? '分享卡片已开始下载。' : 'Share card download started.',
  cardFailed: zh ? '无法保存卡片。请复制链接或扫描二维码。' : 'Could not save the card. Copy the link or scan the QR code.',
  close: zh ? '关闭' : 'Close',
}
