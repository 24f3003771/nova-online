/** Only addresses that end in exactly @iimb.ac.in (or @iimbx.iimb.ac.in, for the Outreach team) may register or log in. The database checks this too. */
export const isIimbEmail = (email: string) => /^[^@\s]+@(iimbx\.)?iimb\.ac\.in$/.test(email.trim().toLowerCase())
