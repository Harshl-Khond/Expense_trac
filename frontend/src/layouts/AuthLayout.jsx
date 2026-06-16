import React, { useEffect, useRef } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';


const AuthLayout = () => {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const canvasRef = useRef(null);

  const [isAnimating, setIsAnimating] = React.useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setIsAnimating(true);
    const timer = setTimeout(() => setIsAnimating(false), 850);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (token && user) {
      const roleRedirects = {
        EMPLOYEE: '/employee/dashboard',
        MANAGER: '/manager/dashboard',
        FINANCE: '/finance/dashboard',
        AUDITOR: '/auditor/dashboard',
        ADMIN: '/admin/dashboard'
      };
      if (!roleRedirects[user.role]) {
        logout();
      }
    }
  }, [user, token, logout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const mouse = { x: null, y: null, radius: 160 };
    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const drawRoundRect = (c, x, y, w, h, r) => {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    };

    const particles = [];
    const particleCount = 40;

    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.type = Math.floor(Math.random() * 5); // 0: Coin, 1: Bill, 2: Credit Card, 3: Upward Graph, 4: Glow Dot
        this.size = Math.random() * 20 + 16;
        this.speedX = (Math.random() * 0.35 - 0.175);
        this.speedY = (Math.random() * 0.35 - 0.175);
        this.angle = Math.random() * Math.PI * 2;
        this.spinSpeed = (Math.random() * 0.008 - 0.004);
        this.opacity = Math.random() * 0.22 + 0.12;
        this.pulse = Math.random() * 100;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.angle += this.spinSpeed;
        this.pulse += 0.015;

        // Wrap-around screen bounds
        if (this.x < -60) this.x = width + 60;
        if (this.x > width + 60) this.x = -60;
        if (this.y < -60) this.y = height + 60;
        if (this.y > height + 60) this.y = -60;

        // Interactive mouse gravity / repulsion
        if (mouse.x !== null && mouse.y !== null) {
          const dx = this.x - mouse.x;
          const dy = this.y - mouse.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < mouse.radius) {
            const force = (mouse.radius - distance) / mouse.radius;
            // Push away from mouse
            const forceX = (dx / distance) * force * 1.2;
            const forceY = (dy / distance) * force * 1.2;
            this.x += forceX;
            this.y += forceY;
          }
        }
      }

      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.globalAlpha = this.opacity + Math.sin(this.pulse) * 0.04;

        if (this.type === 0) {
          // Drawing a Gold Coin
          ctx.beginPath();
          ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(0, 0, this.size / 10, 0, 0, this.size / 2);
          grad.addColorStop(0, '#FFE082');
          grad.addColorStop(0.8, '#FFB300');
          grad.addColorStop(1, '#FFA000');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, this.size / 3, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.font = `bold ${this.size * 0.52}px 'Poppins', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', 0, 0.5);

        } else if (this.type === 1) {
          // Drawing a Cash Bill (Emerald gradient)
          const w = this.size * 1.45;
          const h = this.size * 0.85;
          drawRoundRect(ctx, -w / 2, -h / 2, w, h, 4);
          const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          grad.addColorStop(0, '#A7F3D0');
          grad.addColorStop(1, '#059669');
          ctx.fillStyle = grad;
          ctx.fill();

          drawRoundRect(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 3);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(0, 0, w / 4, h / 3.2, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.fill();

        } else if (this.type === 2) {
          // Drawing a Credit Card (Indigo/Purple)
          const w = this.size * 1.5;
          const h = this.size * 0.95;
          drawRoundRect(ctx, -w / 2, -h / 2, w, h, 5);
          const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          grad.addColorStop(0, '#C084FC');
          grad.addColorStop(1, '#6366F1');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.fillStyle = '#FFE082';
          ctx.beginPath();
          drawRoundRect(ctx, -w / 2 + 4, -h / 4.5, 6, 5, 1);
          ctx.fill();

          ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
          ctx.fillRect(-w / 2, -h / 8, w, h / 5);

        } else if (this.type === 3) {
          // Drawing a Rising Line Graph Arrow
          const s = this.size;
          ctx.beginPath();
          ctx.moveTo(-s / 2, s / 3);
          ctx.lineTo(-s / 6, s / 6);
          ctx.lineTo(s / 6, -s / 6);
          ctx.lineTo(s / 2, -s / 2);
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(s / 2 - 5, -s / 2);
          ctx.lineTo(s / 2, -s / 2);
          ctx.lineTo(s / 2, -s / 2 + 5);
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.stroke();

          const points = [
            [-s / 2, s / 3],
            [-s / 6, s / 6],
            [s / 6, -s / 6],
            [s / 2, -s / 2]
          ];
          ctx.fillStyle = '#FFFFFF';
          points.forEach(([px, py]) => {
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });

        } else {
          // Drawing a Soft Glowing Star or Particle Orb
          ctx.beginPath();
          ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size / 2);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
          grad.addColorStop(0.5, 'rgba(139, 92, 246, 0.18)');
          grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
          ctx.fillStyle = grad;
          ctx.fill();
        }

        ctx.restore();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Connect near elements with faint line web links
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 180) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(139, 92, 246, ${(1 - dist / 180) * 0.085})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      particles.forEach((p) => {
        p.update();
        p.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  if (token && user) {
    const roleRedirects = {
      EMPLOYEE: '/employee/dashboard',
      MANAGER: '/manager/dashboard',
      FINANCE: '/finance/dashboard',
      AUDITOR: '/auditor/dashboard',
      ADMIN: '/admin/dashboard'
    };
    const redirectPath = roleRedirects[user.role];
    if (redirectPath) {
      return <Navigate to={redirectPath} replace />;
    }
  }

  return (
    <div className="auth-fullscreen-wrapper">
      <canvas ref={canvasRef} className="auth-canvas-bg"></canvas>
      <div className="auth-container-card">
        {/* Dynamic sliding graphic panel */}
        <div className={`auth-graphic-panel ${isRegister ? 'pos-left' : 'pos-right'}`}>
          {/* Glowing Glass Shine Sweep */}
          <div className={`shine-sweep ${isAnimating ? 'run-sweep' : ''}`} />

          {/* Animated Background Blobs */}
          <div className="auth-bg-blob blob-1"></div>
          <div className="auth-bg-blob blob-2"></div>

          {/* Squishable / Skewable child content container */}
          <div className={`auth-graphic-content-wrapper d-flex flex-column justify-content-between h-100 w-100 ${isAnimating ? 'panel-contract' : ''}`} style={{ position: 'relative', zIndex: 3 }}>
            <div className="d-flex align-items-center gap-2 mb-4">
              {/* Custom SVG logo representing the striped circle in the design */}
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
                <circle cx="16" cy="16" r="16" fill="white" fillOpacity="0.2"/>
                <line x1="4" y1="10" x2="28" y2="10" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <line x1="2" y1="16" x2="30" y2="16" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <line x1="4" y1="22" x2="28" y2="22" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
              <span className="fw-bold fs-5 text-white tracking-tight">ExpenseFlow</span>
            </div>

            {/* Explosive layered 3D Laptop illustration scene */}
            <div className="isometric-container">
              <div className="laptop-3d">
                {/* Layer 5: Screen/Lid */}
                <div className="laptop-layer screen-layer">
                  <div className="screen-bezel">
                    <div className="screen-display">
                      {/* Glowing stats/charts on screen */}
                      <div className="d-flex flex-column align-items-center justify-content-center h-100 text-white p-2">
                        <div className="fw-bold mb-1 opacity-75" style={{ fontSize: '0.75rem' }}>Expense Flow</div>
                        <div className="screen-chart-bars">
                          <div className="screen-chart-bar bar-1"></div>
                          <div className="screen-chart-bar bar-2"></div>
                          <div className="screen-chart-bar bar-3"></div>
                          <div className="screen-chart-bar bar-4"></div>
                        </div>
                        <div className="opacity-50" style={{ fontSize: '0.6rem' }}>Secure Sync</div>
                      </div>
                      <div className="screen-glow"></div>
                    </div>
                  </div>
                </div>

                {/* Layer 4: Orange/Yellow layer */}
                <div className="laptop-layer middle-layer-yellow"></div>

                {/* Layer 3: Pink layer */}
                <div className="laptop-layer middle-layer-pink"></div>

                {/* Layer 2: Keyboard & chassis base */}
                <div className="laptop-layer chassis-layer">
                  <div className="keyboard-area">
                    <div className="key-row">
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                    </div>
                    <div className="key-row">
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                      <span className="key-cap"></span>
                    </div>
                    <div className="trackpad"></div>
                  </div>
                </div>

                {/* Layer 1: Base Shadow */}
                <div className="laptop-layer base-shadow"></div>

                {/* Layer 0: Pulse Ring Scanner */}
                <div className="laptop-layer pulse-ring"></div>
              </div>
            </div>

            <div className="text-white-50 small">
              &copy; {new Date().getFullYear()} ExpenseFlow Inc. All rights reserved.
            </div>
          </div>
        </div>

        {/* Form panel container */}
        <div className={`auth-forms-wrapper ${isRegister ? 'slide-right' : 'slide-left'}`}>
          <div className={`w-100 ${isAnimating ? 'form-fade-transition' : ''}`} style={{ maxWidth: '400px' }}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;

