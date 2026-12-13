// 成果图压缩：最长边缩到 maxSize，转 JPEG 后存成 data URL（跟着账号进数据库）
export function compressImage(file, maxSize = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onerror = () => reject(new Error('这张图读不出来，换一张试试'))
    reader.onload = () => {
      const img = new Image()

      img.onerror = () => reject(new Error('这张图的格式浏览器不支持'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }

      img.src = reader.result
    }

    reader.readAsDataURL(file)
  })
}
