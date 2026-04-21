import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              KolaholRents
            </span>
            <p className="text-sm text-gray-500 mt-1">
              Smart rent and utility management system.
            </p>
          </div>
          <div className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} KolaholRents. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
