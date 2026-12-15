import { useContext, useState } from 'react'
import { ArrowRight, Plus, Wallet, ShoppingBag, Users, Box, Shapes } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Store, money, Thumb, Feedback } from './ui'
import { useApi } from './api'
import { RecordsTable } from './Records'

function Revenue({ series }) {
    const [days, setDays] = useState(14)
    const [hover, setHover] = useState(null)
    const data = series.slice(-days)
    const max = Math.max(4, ...data.map((d) => d.amount))
    const unit = Math.pow(10, Math.floor(Math.log10(max / 4)))
    const step = Math.ceil(max / 4 / unit) * unit
    const total = data.reduce((sum, d) => sum + d.amount, 0)
    const label = (i) =>
        new Date(data[i].date + 'T00:00:00').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        })
    const points = data.map((d, i) => [(i * 600) / (days - 1), 160 - (d.amount / (4 * step)) * 160])
    let path = 'M' + points[0].join(' ')
    for (let i = 1; i < days; i++) {
        const [x, y] = points[i],
            [a, b] = points[i - 1]
        const mid = (x + a) / 2
        path += ' C' + mid + ' ' + b + ' ' + mid + ' ' + y + ' ' + x + ' ' + y
    }
    const active = hover == null ? days - 1 : Math.min(hover, days - 1)
    return (
        <section className="panel revenue">
            <div className="row">
                <h2>Revenue</h2>
                <select
                    aria-label="Revenue period"
                    value={days}
                    onChange={(e) => {
                        setDays(+e.target.value)
                        setHover(null)
                    }}
                >
                    {[7, 14, 30].map((d) => (
                        <option key={d} value={d}>
                            Last {d} days
                        </option>
                    ))}
                </select>
            </div>
            <b className="sum">{money(total)}</b>
            <div className="graph" onPointerLeave={() => setHover(null)}>
                {[4, 3, 2, 1, 0].map((i) => (
                    <div key={i} className="gridline" style={{ top: (4 - i) * 25 + '%' }}>
                        <span>
                            {'$' + Intl.NumberFormat('en', { notation: 'compact' }).format(step * i)}
                        </span>
                    </div>
                ))}
                <svg
                    viewBox="0 0 600 160"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Daily revenue"
                >
                    <defs>
                        <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#7559ee" stopOpacity=".28" />
                            <stop offset="100%" stopColor="#7559ee" stopOpacity=".015" />
                        </linearGradient>
                    </defs>
                    <path d={path + ' L600 160 L0 160Z'} fill="url(#fill)" />
                    <path
                        d={path}
                        stroke="#7050e6"
                        strokeWidth="3"
                        fill="none"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
                {data.map((d, i) => (
                    <button
                        className="point"
                        key={d.date}
                        style={{ left: points[i][0] / 6 + '%', width: 100 / (days - 1) + '%' }}
                        aria-label={label(i) + ' ' + money(d.amount)}
                        onPointerEnter={() => setHover(i)}
                        onFocus={() => setHover(i)}
                        onBlur={() => setHover(null)}
                    >
                        {i === active && <i style={{ top: points[i][1] / 1.6 + '%' }} />}
                    </button>
                ))}
                {hover !== null && (
                    <div
                        className="tip"
                        style={{ left: Math.min(85, Math.max(15, points[active][0] / 6)) + '%' }}
                    >
                        {label(active)} · {money(data[active].amount)}
                    </div>
                )}
                {[0, 1, 2, 3, 4].map((i) => {
                    const j = Math.round((i * (days - 1)) / 4)
                    return (
                        <small key={i} style={{ left: points[j][0] / 6 + '%' }}>
                            {label(j)}
                        </small>
                    )
                })}
            </div>
        </section>
    )
}

export default function Dashboard() {
    const { version, open } = useContext(Store)
    const state = useApi('dashboard', version)
    if (!state.data) return <Feedback state={state} />
    const d = state.data
    const metrics = [
        ['Total revenue', money(d.total_revenue), Wallet, 'orders'],
        ['Orders', d.total_orders, ShoppingBag, 'orders'],
        ['Products', d.total_products, Box, 'products'],
        ['Categories', d.total_categories, Shapes, 'categories'],
        ['Customers', d.total_users, Users, 'users'],
    ]
    return (
        <>
            <div className="heading">
                <div>
                    <h1>Store overview</h1>
                    <p>All-time sales and activity across your store.</p>
                </div>
                <button className="primary" onClick={() => open('orders')}>
                    <Plus />
                    New order
                </button>
            </div>
            <div className="metrics">
                {metrics.map(([label, value, Icon, target], i) => (
                    <Link key={label} to={'/' + target}>
                        <div>
                            <span className={'badge tint' + i}>
                                <Icon />
                            </span>
                            {label}
                        </div>
                        <b>{value}</b>
                    </Link>
                ))}
            </div>
            <div className="reports">
                <Revenue series={d.daily_revenue} />
                <section className="panel popular">
                    <div className="row">
                        <h2>Top products</h2>
                        <Link className="textlink" to="/products">
                            View all <ArrowRight />
                        </Link>
                    </div>
                    <p>By units sold · All time</p>
                    {d.top_products.map((item) => (
                        <Link className="product" key={item.id} to={'/products/' + item.id}>
                            <Thumb item={item} />
                            <span>
                                {item.name}
                                <small>{item.units} sold</small>
                            </span>
                            <b>{money(item.sales)}</b>
                        </Link>
                    ))}
                    {!d.top_products.length && <p className="blank">Add order items to see sales.</p>}
                </section>
            </div>
            <section className="panel">
                <div className="row padded">
                    <h2>Latest orders</h2>
                    <Link className="textlink" to="/orders">
                        View all <ArrowRight />
                    </Link>
                </div>
                <RecordsTable type="orders" rows={d.latest_orders} preview />
            </section>
        </>
    )
}
