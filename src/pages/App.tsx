import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { PostItem, PostDetail } from '../types'
import { io, Socket } from 'socket.io-client'
import { motion, AnimatePresence } from 'framer-motion'

type Sort = 'date' | 'votes'
type Status = 'all' | 'open' | 'answered'

function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null)
  useEffect(() => {
    const s = io(import.meta.env.VITE_API_URL, {
  transports: ['websocket'],
  withCredentials: true
});
    setSocket(s)
    return () => { s.disconnect() }
  }, [])
  return socket
}

export default function App() {
  const [items, setItems] = useState<PostItem[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('date')
  const [status, setStatus] = useState<Status>('all')
  const [author, setAuthor] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<PostDetail | null>(null)

  const socket = useSocket()

  async function load() {
    const { data } = await api.get('/posts', { params: { search, author, dateFrom, dateTo, sort, status, page, pageSize } })
    setItems(data.items)
    setTotal(data.total)
  }

  useEffect(() => { load() }, [search, sort, status, page])

    useEffect(() => {
    if (!socket) return
    const onNew = (p:any)=> load()
    const onUp = (p:any)=> load()
    const onUpd = (p:any)=> load()
    socket.on('post:new', onNew)
    socket.on('post:upvote', onUp)
    socket.on('post:update', onUpd)
    socket.on('reply:new', (r:any)=> {
      if (detail && r.postId === detail.id) openDetail(detail.id)
    })
    return ()=>{
      socket.off('post:new', onNew)
      socket.off('post:upvote', onUp)
      socket.off('post:update', onUpd)
      socket.off('reply:new')
    }
  }, [socket, detail, search, sort, status, page])

  const pages = Math.max(1, Math.ceil(total / pageSize))

  async function openDetail(id: string) {
    const { data } = await api.get(`/posts/${id}`)
    setDetail(data)
  }

  async function createPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    await api.post('/posts', { title: fd.get('title'), content: fd.get('content') })
    setCreating(false)
    setPage(1)
    setSearch('')
    await load()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 to-zinc-900 text-zinc-100">

      {/* HEADER */}
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-zinc-950/80 border-b border-zinc-800 shadow-lg">
        <div className="container-slim py-4 flex items-center gap-3">
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold tracking-tight text-indigo-400"
          >
            Learnato Forum
          </motion.div>

          <div className="ml-auto flex items-center gap-2">
            <motion.button whileTap={{ scale: 0.95 }} className="btn-ghost text-indigo-300" onClick={() => setCreating(true)}>
              + New Post
            </motion.button>
          </div>
        </div>
      </header>

      {/* FILTERS */}
      <main className="container-slim py-6 space-y-4">
        <section className="glass p-4 space-y-3">
          <div className="flex flex-wrap gap-3 items-center">
            <input className="input input-focus w-full md:max-w-xs" placeholder="Filter by author..." value={author} onChange={e=>{ setPage(1); setAuthor(e.target.value) }} />
            <input type="date" className="input input-focus md:max-w-[10rem]" value={dateFrom} onChange={e=>{ setPage(1); setDateFrom(e.target.value) }} />
            <input type="date" className="input input-focus md:max-w-[10rem]" value={dateTo} onChange={e=>{ setPage(1); setDateTo(e.target.value) }} />
            <input className="input input-focus flex-1" placeholder="🔍 Search posts..." value={search} onChange={e=>{ setPage(1); setSearch(e.target.value) }} />

            <select value={sort} onChange={e=>setSort(e.target.value as Sort)} className="input input-focus">
              <option value="date">Newest</option>
              <option value="votes">Top</option>
            </select>

            <select value={status} onChange={e=>setStatus(e.target.value as Status)} className="input input-focus">
              <option value="all">All</option>
              <option value="open">Open</option>
              <option value="answered">Answered</option>
            </select>
          </div>
        </section>

        {/* POSTS */}
        <section className="grid gap-3">
          <AnimatePresence>
            {items.map((p) => (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="glass p-5 cursor-pointer card-hover"
                onClick={() => openDetail(p.id)}
              >
                <div className="flex items-start gap-4">
                  {/* Votes */}
                  <div className="text-center w-16 shrink-0">
                    <motion.button
                      whileTap={{ scale: 0.8 }}
                      onClick={(e)=>{ e.stopPropagation(); api.post(`/posts/${p.id}/upvote`) }}
                      className="rounded-lg px-2 py-1 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition"
                    >▲</motion.button>
                    <div className="text-xl font-bold text-indigo-400">{p.votes}</div>
                    <div className="text-xs opacity-70">votes</div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">{p.title}</h3>
                      {p.answered && <span className="badge border-green-700 bg-green-900/40 text-green-300">Answered</span>}
                      <span className="badge">{p._count.replies} replies</span>
                    </div>
                    <p className="opacity-80 line-clamp-2">{p.content}</p>
                    <div className="text-xs opacity-60">by {p.author.name} • {new Date(p.createdAt).toLocaleString()}</div>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </section>

        {/* PAGINATION */}
        <section className="flex items-center justify-between pt-4 opacity-80 text-sm">
          Page {page} / {pages} • {total} posts
          <div className="flex gap-2">
            <button className="btn-ghost" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Prev</button>
            <button className="btn-ghost" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button>
          </div>
        </section>
      </main>

      {/* CREATE POST MODAL */}
      <AnimatePresence>
        {creating && (
          <motion.div className="fixed inset-0 bg-black/50 backdrop-blur-md grid place-items-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form
              onSubmit={createPost}
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass p-6 w-full max-w-xl space-y-4 border-indigo-500/20 shadow-2xl"
            >
              <div className="text-xl font-semibold text-indigo-300">Create Post</div>
              <input name="title" className="input input-focus w-full" placeholder="Title" />
              <textarea name="content" className="input input-focus w-full h-40" placeholder="Write your question..." />
              <div className="flex gap-2 justify-end">
                <button type="button" className="btn-ghost" onClick={()=>setCreating(false)}>Cancel</button>
                <button className="btn-primary">Publish</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* POST DETAILS MODAL */}
      <AnimatePresence>
        {detail && (
          <motion.div className="fixed inset-0 bg-black/50 backdrop-blur-md grid place-items-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass p-6 w-full max-w-3xl space-y-6 border-indigo-500/20 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3">
                <div className="text-xl font-semibold flex-1">{detail.title}</div>
                <button className="btn-ghost" onClick={()=>api.post(`/posts/${detail.id}/upvote`)}>▲ {detail.votes}</button>
                <button className="btn-ghost" onClick={()=>api.post(`/posts/${detail.id}/mark-answered`).then(()=>openDetail(detail.id))}>
                  {detail.answered ? 'Unmark Answered' : 'Mark Answered'}
                </button>
                <button className="btn-ghost" onClick={()=>setDetail(null)}>Close</button>
              </div>

              <p className="opacity-90">{detail.content}</p>
              <div className="text-xs opacity-60">by {detail.author.name} • {new Date(detail.createdAt).toLocaleString()}</div>

              <hr className="border-zinc-800" />

              <div className="space-y-3 max-h-[45vh] overflow-auto pr-1">
                {detail.replies.map(r => (
                  <div key={r.id} className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 animate-pop">
                    <div className="text-sm opacity-80">{r.content}</div>
                    <div className="text-xs opacity-50 mt-1">by {r.author.name} • {new Date(r.createdAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>

              <form className="flex gap-2" onSubmit={async(e)=>{
                e.preventDefault()
                const fd = new FormData(e.currentTarget as HTMLFormElement)
                await api.post(`/posts/${detail.id}/reply`, { content: fd.get('content') })
                ;(e.currentTarget as HTMLFormElement).reset()
                openDetail(detail.id)
              }}>
                <input name="content" className="input input-focus flex-1" placeholder="Write a reply..." />
                <button className="btn-primary">Reply</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
