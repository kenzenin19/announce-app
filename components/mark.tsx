// CSB bell logo (static). White tile so it reads on light and dark backgrounds.
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="102 112 820 820"
      role="img"
      aria-label="CSB"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="102" y="112" width="820" height="820" rx="150" fill="#fff" stroke="#cfe3e0" strokeWidth="6" />
<path d="M472,214 L464,184 L485,157 L541,157 L562,184 L554,214" fill="none" stroke="#0a3d42" strokeWidth="22"/>
<path d="M430,240 H594 L744,336 L755,400 V610 L770,680 L810,722 V787 H214 V722 L254,680 L268,610 V400 L279,336 Z" fill="#e3f6f3"/>
<g fill="none" stroke="#0a3d42" strokeWidth="28" strokeMiterlimit="10">
<path d="M352,268 L424,225 H600 L752,328 L764,398"/>
<path d="M336,290 L272,330 L260,396"/>
<path d="M776,620 L788,692 L826,736 V801 H718"/>
<path d="M246,620 L234,692 L196,736 V801 H304"/>
<path d="M338,801 H668"/>
</g>
<g fill="none" stroke="#14b8a6" strokeWidth="5">
<path d="M304,384 L298,340 L433,258 H589 L722,340 L728,384"/>
<path d="M283,650 L274,692 L230,742 V762 H797 V742 L752,692 L742,650"/>
</g>
<g fill="#0a3d42">
<path d="M319 405 H397 L425 433 V480 H378 V455 L372 450 H345 L339 456 V565 L345 571 H372 L378 565 V540 H425 V590 L397 618 H319 L291 590 V433 Z"/>
<path d="M475 405 H549 L577 433 V462 H530 V452 H499 V478 L507 486 H549 L577 514 V590 L549 618 H475 L447 590 V562 H494 V572 H525 V546 L517 538 H475 L447 510 V433 Z"/>
<path fillRule="evenodd" d="M600 405 H702 L730 433 V490 L714 506 L730 522 V590 L702 618 H600 Z M648 452 H684 L690 458 V480 H648 Z M648 540 H684 L690 546 V572 H648 Z"/>
<rect x="443" y="715" width="138" height="7"/>
</g>
<g fill="#14b8a6">
<polygon points="267,412 182,497 182,527 267,610 267,565 215,512 267,458"/>
<polygon points="757,412 842,497 842,527 757,610 757,565 809,512 757,458"/>
<rect x="443" y="667" width="28" height="25"/><rect x="494" y="662" width="35" height="30"/><rect x="555" y="667" width="27" height="25"/>
</g>
<path d="M468,808 V850 L486,866 H540 L558,850 V808" fill="none" stroke="#0a3d42" strokeWidth="22"/>
    </svg>
  )
}
