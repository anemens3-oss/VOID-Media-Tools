import { Link } from 'react-router-dom';
import { VoidLogo } from '@/components/brand/VoidLogo';

export function Footer() {
  return (
    <footer className="border-t border-[#1B2029] bg-[#08090B]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex">
              <VoidLogo size={26} />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#969DA8]">
              Precision tools for your digital media. Fast, free, and engineered to process your files locally inside the browser whenever possible.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#1E242E] bg-[#101216] px-3 py-1 text-[11px] text-[#626B78]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4C8DFF]" />
              No accounts · No hidden uploads · Free to use
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 md:col-span-7">
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#F4F6F8]">
                Tools
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#969DA8]">
                <li><Link to="/" className="hover:text-[#F4F6F8] transition-colors">All Tools</Link></li>
                <li><Link to="/video" className="hover:text-[#F4F6F8] transition-colors">Video</Link></li>
                <li><Link to="/audio" className="hover:text-[#F4F6F8] transition-colors">Audio</Link></li>
                <li><Link to="/images" className="hover:text-[#F4F6F8] transition-colors">Images</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#F4F6F8]">
                Platforms
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#969DA8]">
                <li><Link to="/social/youtube" className="hover:text-[#F4F6F8] transition-colors">YouTube</Link></li>
                <li><Link to="/social/youtube-music" className="hover:text-[#F4F6F8] transition-colors">YouTube Music</Link></li>
                <li><Link to="/social/pinterest" className="hover:text-[#F4F6F8] transition-colors">Pinterest</Link></li>
                <li><Link to="/social/instagram" className="hover:text-[#F4F6F8] transition-colors">Instagram</Link></li>
                <li><Link to="/social/facebook" className="hover:text-[#F4F6F8] transition-colors">Facebook</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#F4F6F8]">
                Company
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#969DA8]">
                <li><Link to="/about" className="hover:text-[#F4F6F8] transition-colors">About</Link></li>
                <li><Link to="/privacy" className="hover:text-[#F4F6F8] transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#F4F6F8] transition-colors">Terms of Service</Link></li>
                <li><Link to="/contact" className="hover:text-[#F4F6F8] transition-colors">Contact</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-[#181D25] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#626B78]">© 2026 VOID Media Tools</p>
          <p className="text-xs text-[#626B78]">
            Respecting copyright, platform rules, and user privacy.
          </p>
        </div>
      </div>
    </footer>
  );
}
