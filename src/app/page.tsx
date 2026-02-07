'use client';

import dynamic from "next/dynamic";

const Map = dynamic(() => import("../components/Map"), { ssr: false });

export default function Home() {
  return (
    <main className="flex min-h-screen">
      <section className="w-80 border-r border-zinc-200 bg-zinc-50 p-4 space-y-4">
        <h1 className="text-xl font-semibold">Vancouver Housing Map</h1>
        <p className="text-sm text-zinc-600">
          Skeleton demo: Leaflet map on the right, sidebar for controls on the left.
        </p>
        <div>
          <label htmlFor="density" className="block text-sm font-medium mb-1">
            Density (stories)
          </label>
          <input
            id="density"
            type="range"
            min={4}
            max={12}
            step={2}
            defaultValue={6}
            className="w-full"
          />
        </div>
        <div className="text-sm text-zinc-700">
          <p>Mock infrastructure cost: $1,300,000</p>
          <p>Mock municipal revenue: $1,500,000</p>
        </div>
      </section>

      <section className="flex-1">
        <div className="h-screen w-full">
          <Map />
        </div>
      </section>
    </main>
  );
}
