import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="font-display text-8xl sm:text-9xl text-[#C6FF00]">404</div>
      <h1 className="font-display text-4xl text-white mt-2 mb-3">PAGE NOT FOUND</h1>
      <p className="text-neutral-400 text-sm max-w-md mb-8">
        The page you are looking for doesn&apos;t exist or has been moved. Let&apos;s get
        you back on track.
      </p>
      <Link
        to="/"
        className="px-7 py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm hover:bg-[#d8ff4d] transition shadow-neon"
      >
        Back to Home
      </Link>
    </div>
  );
}
