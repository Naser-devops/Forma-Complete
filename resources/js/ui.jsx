import { createContext, useContext } from 'react'
import {
    Box,
    Lamp,
    Armchair,
    Coffee,
    Flower2,
    BookOpen,
    Package,
    Shapes,
    Users,
    ShoppingBag,
    ListOrdered,
    Layers,
    ArrowUpRight,
    Pencil,
    Trash2,
    LoaderCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'

export const Store = createContext(null)
export const types = {
    orders: ['Orders', 'order', ShoppingBag],
    'order-items': ['Order items', 'order item', ListOrdered],
    products: ['Products', 'product', Box],
    categories: ['Categories', 'category', Shapes],
    users: ['Customers', 'customer', Users],
}
export const money = (value) =>
    Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export const date = (value) =>
    new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const number = (id) => '#' + String(id).padStart(4, '0')

export function Thumb({ item }) {
    const name = item.name || item.product_name || ''
    const icons = [
        [/chair|stool|bench|side table|furniture/i, Armchair],
        [/lamp|light|pendant/i, Lamp],
        [/cup|bowl|plate|glass|mug/i, Coffee],
        [/vase|decor|candle|mirror|clock/i, Flower2],
        [/desk|book|workspace/i, BookOpen],
        [/throw|textile|cushion|blanket|rug/i, Layers],
    ]
    const index = icons.findIndex(([regex]) => regex.test(name))
    const Icon = icons[index]?.[1] || Package
    return item.image_url ? (
        <img className="thumb" src={item.image_url} alt="" />
    ) : (
        <span className={'thumb tint' + index}>
            <Icon size={21} />
        </span>
    )
}

export function Person({ user }) {
    return (
        <span className="person">
            <span className={'avatar tint' + (user.id % 6)}>
                {user.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((x) => x[0])
                    .join('')
                    .toUpperCase()}
            </span>
            {user.name}
        </span>
    )
}

export function Status({ value }) {
    return <span className={'status ' + value}>{value}</span>
}

export function Feedback({ state }) {
    const { refresh } = useContext(Store)
    return state.error ? (
        <div className="blank" role="alert">
            {state.error} <button onClick={refresh}>Retry</button>
        </div>
    ) : (
        <div className="blank" role="status">
            <LoaderCircle className="spin" /> Loading…
        </div>
    )
}

export function Actions({ type, row, compact = false }) {
    const { open } = useContext(Store)
    return (
        <div className="actions">
            {!compact && (
                <Link
                    className="icon"
                    aria-label="View details"
                    title="View details"
                    to={'/' + type + '/' + row.id}
                >
                    <ArrowUpRight />
                </Link>
            )}
            <button className="icon" aria-label="Edit" title="Edit" onClick={() => open(type, row)}>
                <Pencil />
            </button>
            <button
                className="icon danger"
                aria-label="Delete"
                title="Delete"
                onClick={() => open(type, row, 'delete')}
            >
                <Trash2 />
            </button>
        </div>
    )
}
