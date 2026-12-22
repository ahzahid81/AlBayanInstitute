import { Component } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "./ui";

// Shown instead of a blank screen when a page could not be opened, for example
// when the internet drops while it is loading.
export default class PageError extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-semibold text-gray-900">This page could not be opened. Please check your internet and try again.</p>
        <p className="text-gray-600">পাতাটি খোলা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>
        <Button icon={RotateCcw} onClick={() => window.location.reload()}>Try again / আবার চেষ্টা করুন</Button>
      </div>
    );
  }
}
