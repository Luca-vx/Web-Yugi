import { Link } from 'react-router-dom';

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="WebYugi — página inicial">
      <img className="brand-logo" src="/images/webyugi-logo.png" alt="" />
    </Link>
  );
}
