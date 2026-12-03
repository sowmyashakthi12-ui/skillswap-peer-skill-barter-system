export default function Avatar({ name = 'U', color = '#0d9488', size = 40, src }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt={name}
        style={{ width: size, height: size, objectFit: 'cover', background: color }}
      />
    );
  }
  return (
    <div className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}>
      {initials || 'U'}
    </div>
  );
}
