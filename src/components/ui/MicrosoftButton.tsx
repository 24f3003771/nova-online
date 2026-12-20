import { Button } from './Button'

/** Sign in with the IIMB Microsoft account. No password, no emailed code. */
export function MicrosoftButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  return (
    <Button variant="outline" size="lg" fullWidth loading={loading} onClick={onClick} className="border-nova-ink/20 text-nova-text hover:border-nova-ink/50"
      icon={<svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true"><path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" /><path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" /></svg>}>
      Continue with Microsoft
    </Button>
  )
}

/** The line between the Microsoft button and the password form. */
export function OrPassword() {
  return (
    <p className="my-5 flex items-center gap-3 text-sm text-nova-muted before:h-px before:flex-1 before:bg-nova-ink/15 after:h-px after:flex-1 after:bg-nova-ink/15">
      or use your password
    </p>
  )
}
