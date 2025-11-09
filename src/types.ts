export type PostItem = {
  id: string
  title: string
  content: string
  votes: number
  answered: boolean
  createdAt: string
  updatedAt: string
  author: { name: string }
  _count: { replies: number }
}

export type PostDetail = {
  id: string
  title: string
  content: string
  votes: number
  answered: boolean
  createdAt: string
  updatedAt: string
  author: { name: string }
  replies: { id: string; content: string; createdAt: string; author: { name: string } }[]
}
