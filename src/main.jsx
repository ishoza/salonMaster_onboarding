import { Component } from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { Footer } from './ui';
import Home from './Home';
import './index.css';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="box m-8 text-center">Kuch galat ho gaya. <button className="underline" onClick={() => location.reload()}>Reload</button></div> : this.props.children; }
}
ReactDOM.createRoot(document.getElementById('root')).render(<><Boundary><Home /></Boundary><Footer /><Toaster position="top-center" /></>);
