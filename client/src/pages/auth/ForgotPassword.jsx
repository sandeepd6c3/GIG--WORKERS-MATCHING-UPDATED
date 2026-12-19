import React from 'react';
import {Link} from 'react-router-dom';
export default function ForgotPassword(){return <div className="section container" style={{maxWidth:500}}><h1>Account access</h1><p>Sign in with a previously verified email or mobile OTP, or your linked Google account. For legacy password and administrator account recovery, contact the platform administrator.</p><Link to="/login" className="btn btn-primary">Back to sign in</Link></div>}
