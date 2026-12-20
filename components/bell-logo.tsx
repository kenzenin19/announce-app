import './bell-logo.css'

// Animated CSB bell: frame draws on, letters rise, then the bell swings.
// Used on the sign-in / setup loader. Respects reduced-motion (static).
export function BellLogo({ size = 140 }: { size?: number }) {
  return (
    <svg className="bell" width={size} height={size} viewBox="102 112 820 820" role="img" aria-label="CSB">
      <path className="b-lp" pathLength={1} style={{ animationDelay: '.1s' }} d="M472,214 L464,184 L485,157 L541,157 L562,184 L554,214" />
      <g className="b-swing">
        <path className="b-pale" d="M430,240 H594 L744,336 L755,400 V610 L770,680 L810,722 V787 H214 V722 L254,680 L268,610 V400 L279,336 Z" />
        <g>
          <path className="b-fr" pathLength={1} style={{ animationDelay: '0s' }} d="M352,268 L424,225 H600 L752,328 L764,398" />
          <path className="b-fr" pathLength={1} style={{ animationDelay: '.15s' }} d="M336,290 L272,330 L260,396" />
          <path className="b-fr" pathLength={1} style={{ animationDelay: '.3s' }} d="M776,620 L788,692 L826,736 V801 H718" />
          <path className="b-fr" pathLength={1} style={{ animationDelay: '.3s' }} d="M246,620 L234,692 L196,736 V801 H304" />
          <path className="b-fr" pathLength={1} style={{ animationDelay: '.45s' }} d="M338,801 H668" />
        </g>
        <path className="b-ln" pathLength={1} d="M304,384 L298,340 L433,258 H589 L722,340 L728,384" />
        <path className="b-ln" pathLength={1} style={{ animationDelay: '1.3s' }} d="M283,650 L274,692 L230,742 V762 H797 V742 L752,692 L742,650" />
        <path className="b-nv b-let" style={{ animationDelay: '2.75s' }} d="M319 405 H397 L425 433 V480 H378 V455 L372 450 H345 L339 456 V565 L345 571 H372 L378 565 V540 H425 V590 L397 618 H319 L291 590 V433 Z" />
        <path className="b-nv b-let" style={{ animationDelay: '2.35s' }} d="M475 405 H549 L577 433 V462 H530 V452 H499 V478 L507 486 H549 L577 514 V590 L549 618 H475 L447 590 V562 H494 V572 H525 V546 L517 538 H475 L447 510 V433 Z" />
        <path className="b-nv b-let" style={{ animationDelay: '2.75s' }} fillRule="evenodd" d="M600 405 H702 L730 433 V490 L714 506 L730 522 V590 L702 618 H600 Z M648 452 H684 L690 458 V480 H648 Z M648 540 H684 L690 546 V572 H648 Z" />
        <polygon className="b-bl b-chev" style={{ ['--cx' as string]: '237px' }} points="267,412 182,497 182,527 267,610 267,565 215,512 267,458" />
        <polygon className="b-bl b-chev" style={{ ['--cx' as string]: '-237px' }} points="757,412 842,497 842,527 757,610 757,565 809,512 757,458" />
        <rect className="b-bl b-sq" style={{ animationDelay: '3.5s' }} x="443" y="667" width="28" height="25" />
        <rect className="b-bl b-sq" style={{ animationDelay: '3.7s' }} x="494" y="662" width="35" height="30" />
        <rect className="b-bl b-sq b-s3" x="555" y="667" width="27" height="25" />
        <rect className="b-nv b-under" x="443" y="715" width="138" height="7" />
        <g className="b-clap">
          <path className="b-lp2" d="M468,808 V850 L486,866 H540 L558,850 V808" />
        </g>
      </g>
    </svg>
  )
}
