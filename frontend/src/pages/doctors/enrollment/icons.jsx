// Small line icons for the wizard, used where a text symbol is missing from Satoshi and Inter.
const icon = (children) => function Icon() {
  return (
    <svg className="de-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
};

export const ClubIcon = icon(<><circle cx="8" cy="4.4" r="2.6" /><circle cx="4.5" cy="9.4" r="2.6" /><circle cx="11.5" cy="9.4" r="2.6" /><path d="M8 8.5V14M6 14h4" /></>);
export const ClockIcon = icon(<><circle cx="8" cy="8" r="6.2" /><path d="M8 4.5V8h3" /></>);
export const SearchIcon = icon(<><circle cx="7" cy="7" r="4.6" /><path d="M10.5 10.5 14 14" /></>);
export const PersonIcon = icon(<><circle cx="8" cy="4.8" r="2.8" /><path d="M2.8 14c0-3 2.3-4.8 5.2-4.8s5.2 1.8 5.2 4.8z" /></>);
export const InfoIcon = icon(<><circle cx="8" cy="8" r="6.2" /><path d="M8 7.3v4M8 4.8v.1" /></>);
export const CheckIcon = icon(<path d="M3 8.5 6.5 12 13 4.5" />);
export const CloseIcon = icon(<path d="M4 4l8 8M12 4l-8 8" />);
export const LockIcon = icon(<><rect x="3.5" y="7" width="9" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></>);
export const ArrowLeftIcon = icon(<path d="M14 8H2.5M6.5 4l-4 4 4 4" />);
export const ArrowRightIcon = icon(<path d="M2 8h11.5M9.5 4l4 4-4 4" />);
