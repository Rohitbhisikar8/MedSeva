import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 text-xl font-bold text-white">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-600">
              ✚
            </span>
            Med Seva
          </div>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">
            Your neighbourhood pharmacies, connected. We help local stores serve
            you better with transparent pricing, verified inventory and reliable
            delivery.
          </p>
          <p className="mt-4 text-xs text-slate-500">
            Medicines are sold and fulfilled by licensed independent pharmacy
            partners. Prescription medicines require a valid prescription.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Shop</h3>
          <div className="mt-4 space-y-3 text-sm">
            <Link
              href="/?category=Medicines%20%26%20Pharmacy"
              className="block hover:text-white"
            >
              Medicines
            </Link>
            <Link
              href="/?category=Kids%20%26%20Baby%20Care"
              className="block hover:text-white"
            >
              Kids & baby care
            </Link>
            <Link
              href="/?category=Women%27s%20Health%20%26%20Wellness"
              className="block hover:text-white"
            >
              Women&apos;s wellness
            </Link>
            <Link
              href="/?category=Cosmetics%20%26%20Skincare"
              className="block hover:text-white"
            >
              Cosmetics & skincare
            </Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Partner with us</h3>
          <div className="mt-4 space-y-3 text-sm">
            <Link href="/dashboard" className="block hover:text-white">
              Pharmacy login
            </Link>
            <Link href="/dashboard" className="block hover:text-white">
              Rider login
            </Link>
            <span className="block">Support: 1800-120-SEVA</span>
            <span className="block">care@medseva.in</span>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 px-4 py-5 text-center text-xs text-slate-500">
        © 2026 Med Seva Health Technologies · Privacy · Terms · Refund policy
      </div>
    </footer>
  );
}
