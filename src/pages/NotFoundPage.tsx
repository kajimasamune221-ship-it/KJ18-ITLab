import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <p className="text-lg font-bold">ページが見つかりません</p>
      <Link to="/" className="mt-4 inline-block text-teal-700 underline">
        ホームへ戻る
      </Link>
    </div>
  )
}
