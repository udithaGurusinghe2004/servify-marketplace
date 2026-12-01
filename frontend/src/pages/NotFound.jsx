import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Home } from 'lucide-react';

export const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
        <Wrench className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-extrabold text-base-content">404 - Page Not Found</h1>
      <p className="text-sm text-base-content/70 mt-2 max-w-sm">
        The page or service you are looking for doesn't exist or has been relocated.
      </p>
      <Link
        to="/"
        className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl border-none mt-6 text-sm px-6"
      >
        <Home className="w-4 h-4 mr-2" />
        Return to Home
      </Link>
    </div>
  );
};
