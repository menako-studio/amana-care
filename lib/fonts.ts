import { Quicksand, Inter } from 'next/font/google'

// Both families are variable fonts, so one file each covers every weight.
export const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})
