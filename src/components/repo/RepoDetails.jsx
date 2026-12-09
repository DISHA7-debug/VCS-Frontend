import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../Navbar";
import "./createRepo.css";
import { API_URL } from "../../config";

const RepoDetails = () => {
  const { id } = useParams();
  const [repo, setRepo] = useState(null);

  useEffect(() => {
    const fetchRepo = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/repo/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        setRepo(Array.isArray(data) ? data[0] : data);
      } catch (err) {
        console.log(err);
      }
    };

    fetchRepo();
  }, [id]);

  return (
    <>
      <Navbar />

      <div className="repo-page">
        <div className="repo-container">
          <h1 className="repo-title">{repo?.repoName || "Repository"}</h1>
          <p className="repo-subtitle">
            {repo?.description || "No description available"}
          </p>

          <div className="repo-form">
            <p style={{ color: "#8b949e" }}>
              Repo visibility:{" "}
              <span style={{ color: "#e6edf3", fontWeight: "600" }}>
                {repo?.visibility || "public"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default RepoDetails;
