import { iconUrl } from '../lib/assets'

const FILES = {
  card: '盲卡.webp',
  bag: '盲袋.webp',
  box: '盲盒.webp',
}

export default function BoxIcon({ type, size = 18, className = '', alt = '' }) {
  const file = FILES[type] || FILES.card
  return (
    <img
      src={iconUrl(file)}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  )
}
