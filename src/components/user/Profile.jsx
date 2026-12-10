import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./profile.css";
import Navbar from "../Navbar";
import HeatMapProfile from "./HeatMap";
import { useAuth } from "../../hooks/useAuth";
import { apiClient } from "../../lib/apiClient";

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [userDetails, setUserDetails] = useState({
    username: user?.username || "",
  });

  useEffect(() => {
    const fetchUserDetails = async () => {
      if (!user?.id) {
        navigate("/login");
        return;
      }

      try {
        const response = await apiClient.get(`/userProfile/${user.id}`);
        setUserDetails(response.data);
      } catch {
        setUserDetails({ username: user.username });
      }
    };

    fetchUserDetails();
  }, [navigate, user?.id, user?.username]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <>
      <Navbar />

      <button onClick={handleLogout} className="logout-btn">
        Logout
      </button>

      <div className="profile-page-wrapper">
        {/* LEFT */}
        <div className="user-profile-section">
          <div className="profile-image" />

          <h3 className="username">{userDetails.username || "User"}</h3>

          <button className="follow-btn">Follow</button>

          <div className="follower">
            <p>
              <b>10</b> Followers
            </p>
            <p>
              <b>3</b> Following
            </p>
          </div>
        </div>

        {/* RIGHT */}
        <div className="heat-map-section">
          <h3 className="heatmap-title">Recent Contributions</h3>
          <HeatMapProfile />
        </div>
      </div>
    </>
  );
};

export default Profile;
