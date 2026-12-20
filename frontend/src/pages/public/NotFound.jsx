import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Button from '../../components/common/Button';
import Logo from '../../components/common/Logo';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5EC] px-4 py-16 text-center">
      <Logo />
      <div className="mt-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#E5EAE3] bg-white shadow-sm">
        <span className="font-[Manrope] text-3xl font-extrabold text-[#164B35]">404</span>
      </div>
      <h1 className="mt-5 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5A675E]">
        The route you requested doesn’t exist or may have moved. Let’s get you back to
        surplus food redistribution.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button icon={ArrowLeft}>Return Home</Button>
        </Link>
        <Link to="/discover">
          <Button variant="outline" icon={Compass}>
            Discover Food
          </Button>
        </Link>
      </div>
    </div>
  );
}
