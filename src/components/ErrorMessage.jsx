const ErrorMessage = ({ children }) =>
  children && (
    <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-800">
      {children}
    </p>
  );

export default ErrorMessage;
