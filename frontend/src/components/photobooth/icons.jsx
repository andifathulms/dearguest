// Line icons for the camera controls: drawn in currentColor, 24 × 24.
const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

export const CloseIcon = () => <Icon><path d="M6 6l12 12M18 6L6 18" /></Icon>

export const FlipIcon = () => (
  <Icon>
    <path d="M4 9a8 8 0 0 1 14.3-3.5L20 7" /><path d="M20 3v4h-4" />
    <path d="M20 15a8 8 0 0 1-14.3 3.5L4 17" /><path d="M4 21v-4h4" />
  </Icon>
)

export const StoryIcon = () => (
  <Icon><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><rect x="8.5" y="6" width="7" height="8" rx="1" /><path d="M9 17.5h6" /></Icon>
)

export const SoundIcon = ({ on }) => (
  <Icon>
    <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
    {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
  </Icon>
)

export const TimerIcon = () => <Icon><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" /></Icon>
