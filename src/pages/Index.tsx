import { useEffect } from "react";

const Index = () => {
  useEffect(() => {
    // Redirect to login page (root route)
    window.location.href = '/';
  }, []);

  return null;
};

export default Index;
