import { Link } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import pmcLogo from '../assets/pmclogo.svg';

// PMC Brand colors
const PMC_GREEN  = '#385246';
const PMC_ACCENT = '#9BC7AE';
const PMC_TEXT   = '#FFFFFF';

// The academy is a single page (the online course), so the bar is just the
// brand, centred on one line. There is no Login button: browsing and buying
// need no account. Someone already logged in (e.g. an admin, via
// /admin/login) still gets a small Logout at the right.
export default function Navbar({ user, onLogout }) {
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 20 });

  return (
    <AppBar
      position="fixed"
      elevation={scrolled ? 6 : 0}
      sx={{
        background: PMC_GREEN,
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        transition: 'all 0.3s ease',
        '&::after': {
          content: '""',
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          height: '3px',
          background: `linear-gradient(90deg, transparent, ${PMC_ACCENT}, transparent)`,
          opacity: 0.5,
        },
      }}
    >
      <Toolbar sx={{ position: 'relative', justifyContent: 'flex-start', px: { xs: 2, md: 6 }, minHeight: { xs: 72, md: 88 } }}>
        <Box
          component={Link}
          to="/"
          sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 3 }, textDecoration: 'none', minWidth: 0 }}
        >
          <Box component="img" src={pmcLogo} alt="PMC Global Academy"
            sx={{ height: { xs: 52, md: 66 }, width: 'auto', flexShrink: 0 }} />
          <Box sx={{ width: '1px', alignSelf: 'stretch', my: { xs: 1.5, md: 2.5 }, background: 'rgba(255,255,255,0.25)', display: { xs: 'none', sm: 'block' } }} />
          <Typography noWrap sx={{ fontWeight: 700, fontSize: { xs: 14, sm: 17, md: 20 }, color: PMC_TEXT, letterSpacing: { xs: 1, md: 2.5 }, textTransform: 'uppercase' }}>
            PMC Global Academy
          </Typography>
        </Box>

        {user ? (
          <Button
            variant="outlined"
            size="small"
            onClick={onLogout}
            sx={{
              position: 'absolute', right: { xs: 12, md: 24 },
              borderRadius: 6, px: 2,
              color: PMC_TEXT,
              borderColor: 'rgba(255,255,255,0.35)',
              fontSize: 12,
              '&:hover': { borderColor: PMC_TEXT, background: 'rgba(255,255,255,0.1)' },
            }}
          >
            Logout
          </Button>
        ) : null}
      </Toolbar>
    </AppBar>
  );
}
