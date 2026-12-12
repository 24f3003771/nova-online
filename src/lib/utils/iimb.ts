/** Only addresses that end in exactly @iimb.ac.in may register or log in. The database checks this too. */
export const isIimbEmail = (email: string) => /^[^@\s]+@iimb\.ac\.in$/.test(email.trim().toLowerCase())
