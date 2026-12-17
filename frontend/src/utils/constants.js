export const PROFILE = {
  name: 'Shehzada Ather',
  firstName: 'Shehzada',
  lastName: 'Ather',
  role: 'Web Developer',
  education: 'BSIT Student',
  location: 'Lahore, Pakistan',
  tagline:
    'Web developer in Lahore, Pakistan — I build responsive web interfaces and complete full-stack applications, from the first layout to the deployed product.',
  email: 'shehzadaathertanveer@gmail.com',
  phone: '',
  github: 'https://github.com/shehzadaathertanveer',
  linkedin: 'https://www.linkedin.com/in/shehzada-ather',
}

// Defaults for the studio-managed social links; overridden by /api/settings.
export const DEFAULT_SOCIALS = {
  github: PROFILE.github,
  linkedin: PROFILE.linkedin,
  email: PROFILE.email,
  phone: PROFILE.phone,
}

export const ADMIN_EMAIL = 'shehzadaathertanveer@gmail.com'

export const DEFAULT_CAT_NAME = 'Luna'

export const TOKEN_KEY = 'sa_admin_token'
export const INTRO_KEY = 'sa_intro_done'
export const VISITOR_KEY = 'sa_visitor_id'

// Private dashboard URL — deliberately not linked anywhere in the public UI.
export const ADMIN_PATH = '/studio-7f3a9c'

export const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
  { label: 'Contact', href: '#contact' },
]
