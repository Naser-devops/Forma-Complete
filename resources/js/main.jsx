import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Routes, Route, useLocation } from 'react-router-dom'
import { LayoutGrid, Menu, X, CheckCircle2, ChevronRight, Store as Shop, RotateCw } from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '../css/app.css'
import { types, Store } from './ui'
import Dashboard from './Dashboard'
import { Collection, Detail } from './Records'
import Editor from './Editor'

function App() {
    const [version, setVersion] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [notice, setNotice] = useState('')
    const [menu, setMenu] = useState(false)
    const { pathname } = useLocation()
    const section = pathname.split('/')[1]
    const refresh = () => setVersion((v) => v + 1)
    const open = (type, record = null, mode = 'form', initial = {}) =>
        setDialog({ type, record, mode, initial })
    const close = () => setDialog(null)
    function saved(text) {
        close()
        refresh()
        setNotice(text)
    }
    useEffect(() => {
        if (notice) {
            const timeout = setTimeout(() => setNotice(''), 3000)
            return () => clearTimeout(timeout)
        }
    }, [notice, version])
    useEffect(() => {
        setMenu(false)
        window.scrollTo(0, 0)
    }, [pathname])
    useEffect(() => {
        const escape = (e) => {
            if (e.key === 'Escape') setMenu(false)
        }
        window.addEventListener('keydown', escape)
        return () => window.removeEventListener('keydown', escape)
    }, [])
    return (
        <Store.Provider value={{ version, refresh, open, close, saved }}>
            {menu && <button className="shade" aria-label="Close menu" onClick={() => setMenu(false)} />}
            <aside className={menu ? 'shown' : ''}>
                <Link to="/" className="brand" onClick={() => setMenu(false)}>
                    <svg
                        width="32"
                        height="32"
                        viewBox="0 0 32 32"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path d="M2 9 15 2h15L17 9zm0 4 13-1v7L2 30zm17 0 11-1-11 9z" />
                    </svg>
                    Forma
                </Link>
                <nav>
                    <small>Workspace</small>
                    <NavLink to="/" onClick={() => setMenu(false)}>
                        <LayoutGrid />
                        Overview
                    </NavLink>
                    {Object.entries(types).map(([key, [name, , Icon]]) => (
                        <NavLink key={key} to={'/' + key} onClick={() => setMenu(false)}>
                            <Icon />
                            {name}
                        </NavLink>
                    ))}
                </nav>
                <div className="store">
                    <span>
                        <Shop />
                    </span>
                    <div>
                        Forma Home<small>Store management</small>
                    </div>
                </div>
            </aside>
            <div className="workspace">
                <header>
                    <button className="icon mobile" onClick={() => setMenu(!menu)} aria-label="Menu">
                        {menu ? <X /> : <Menu />}
                    </button>
                    <Link to="/">Workspace</Link>
                    <ChevronRight size={15} />
                    <strong>{types[section]?.[0] || 'Overview'}</strong>
                    <button
                        className="icon push"
                        title="Refresh data"
                        aria-label="Refresh data"
                        onClick={refresh}
                    >
                        <RotateCw />
                    </button>
                    <span className="profile" title="Naser Bader">
                        NB
                    </span>
                </header>
                <main>
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        {Object.keys(types).map((type) => (
                            <Route
                                key={type}
                                path={'/' + type}
                                element={<Collection key={type} type={type} />}
                            />
                        ))}
                        {Object.keys(types).map((type) => (
                            <Route
                                key={type + '-detail'}
                                path={'/' + type + '/:id'}
                                element={<Detail type={type} />}
                            />
                        ))}
                        <Route
                            path="*"
                            element={
                                <p>
                                    Page not found. <Link to="/">Go to overview</Link>
                                </p>
                            }
                        />
                    </Routes>
                </main>
            </div>
            {dialog && <Editor {...dialog} />}
            {notice && (
                <div className="toast" role="status">
                    <CheckCircle2 size={18} />
                    {notice}
                </div>
            )}
        </Store.Provider>
    )
}

createRoot(document.getElementById('root')).render(
    <BrowserRouter>
        <App />
    </BrowserRouter>,
)
