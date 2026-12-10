import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import "./createRepo.css";
import { useAuth } from "../../hooks/useAuth";
import { apiClient, toApiClientError } from "../../lib/apiClient";

const CreateRepo = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [repoName, setRepoName] = useState("");
    const [description, setDescription] = useState("");
    const [visibility, setVisibility] = useState(true);
    const [loading, setLoading] = useState(false);

    const handleCreateRepo = async (e) => {
        e.preventDefault();

        if (!repoName.trim()) {
            alert("Repository name is required!");
            return;
        }

        if (!user) {
            alert("User not logged in!");
            navigate("/login");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                name: repoName,
                description,
                visibility: Boolean(visibility),
            };

            await apiClient.post("/repo/create", payload);

            alert("Repository created successfully ✅");
            navigate("/");
        } catch (err) {
            alert(toApiClientError(err).message || "Repo creation failed!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar />

            <div className="repo-page">
                <div className="repo-container">
                    <h1 className="repo-title">Create a new repository</h1>
                    <p className="repo-subtitle">
                        Repositories contain a project's files and version history.
                    </p>

                    <form className="repo-form" onSubmit={handleCreateRepo}>
                        {/* General */}
                        <div className="repo-section">
                            <h3 className="repo-section-title">General</h3>

                            <div className="repo-row">
                                <div className="repo-field">
                                    <label>Owner *</label>
                                    <div className="repo-owner-box">
                                        {user?.username || user?.id}
                                    </div>
                                </div>

                                <div className="repo-field repo-grow">
                                    <label>Repository name *</label>
                                    <input
                                        type="text"
                                        value={repoName}
                                        onChange={(e) => setRepoName(e.target.value)}
                                        placeholder="Enter repository name"
                                    />
                                </div>
                            </div>

                            <div className="repo-field">
                                <label>Description</label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Optional"
                                />
                            </div>
                        </div>

                        {/* Configuration */}
                        <div className="repo-section">
                            <h3 className="repo-section-title">Configuration</h3>

                            <div className="repo-visibility">
                                <label>Choose visibility *</label>

                                <div className="visibility-options">
                                    <label className="vis-option">
                                        <input
                                            type="radio"
                                            name="visibility"
                                            value="public"
                                            checked={visibility === true}
                                            onChange={() => setVisibility(true)}
                                        />
                                        <div>
                                            <p className="vis-title">Public</p>
                                            <p className="vis-desc">Anyone can see this repository.</p>
                                        </div>
                                    </label>

                                    <label className="vis-option">
                                        <input
                                            type="radio"
                                            name="visibility"
                                            value="private"
                                            checked={visibility === false}
                                            onChange={() => setVisibility(false)}
                                        />
                                        <div>
                                            <p className="vis-title">Private</p>
                                            <p className="vis-desc">
                                                Only you can see this repository.
                                            </p>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <button className="create-btn" disabled={loading}>
                            {loading ? "Creating..." : "Create repository"}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};

export default CreateRepo;
