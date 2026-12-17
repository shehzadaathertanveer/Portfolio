import { connectDB, disconnectDB } from '../config/db.js'
import { Project } from '../models/Project.js'

const sampleProjects = [
  {
    title: 'Portfolio Website',
    description:
      'This very site — a cinematic MERN portfolio with an animated cat, glass-shatter transitions, a royal projects gallery and a private admin dashboard.',
    techStack: ['JavaScript', 'Tailwind CSS', 'Canvas', 'Node.js', 'Express', 'MongoDB'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/shehzadaathertanveer/portfolio',
    featured: true,
    order: 1,
  },
  {
    title: 'ShopStack E-Commerce',
    description:
      'Full-stack storefront with product catalogue, cart, Stripe checkout, order tracking and an admin dashboard for inventory.',
    techStack: ['JavaScript', 'Node.js', 'MongoDB', 'Stripe'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/shehzadaathertanveer/shopstack',
    featured: true,
    order: 2,
  },
  {
    title: 'TaskFlow API',
    description:
      'Production-ready REST API for team tasks with JWT auth, role-based access, validation, and a fully layered Express architecture.',
    techStack: ['Node.js', 'Express', 'MongoDB', 'JWT'],
    repoUrl: 'https://github.com/shehzadaathertanveer/taskflow-api',
    featured: false,
    order: 3,
  },
  {
    title: 'DevBoard Analytics',
    description:
      'A real-time dashboard that visualises developer activity with interactive charts, filters and a dark-first responsive UI.',
    techStack: ['JavaScript', 'Chart.js', 'Tailwind CSS', 'Express'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/shehzadaathertanveer/devboard',
    featured: true,
    order: 4,
  },
  {
    title: 'ChatterBox Realtime',
    description:
      'Socket.io chat app with rooms, typing indicators, online presence and a clean message store persisted in MongoDB.',
    techStack: ['JavaScript', 'Socket.io', 'Node.js', 'MongoDB'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/shehzadaathertanveer/chatterbox',
    featured: false,
    order: 5,
  },
  {
    title: 'PixelNotes',
    description:
      'A markdown note-taking app with tags, full-text search, keyboard shortcuts and offline-first local persistence.',
    techStack: ['JavaScript', 'Tailwind CSS', 'IndexedDB'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/shehzadaathertanveer/pixelnotes',
    featured: false,
    order: 6,
  },
]

const seed = async () => {
  try {
    await connectDB()
    await Project.deleteMany({})
    const inserted = await Project.insertMany(sampleProjects)
    console.log(`Seeded ${inserted.length} projects`)
  } catch (error) {
    console.error('Seed failed:', error.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}

seed()
