import React, { useCallback, useEffect, useState } from 'react';
import './Home.css';
import { apibaseurl, callApi, defaultRoles, getJwtPayload, imgurl, mergeRoles, normalizeRoleName, normalizeRoles } from '../lib';
import ProgressBar from './ProgressBar';

const defaultSideMenus = [
    { mid: 1, menu: "Dashboard", icon: "dashboard.png" },
    { mid: 2, menu: "My Task", icon: "mytask.png" },
    { mid: 3, menu: "Task Manager", icon: "taskmanager.png" },
    { mid: 4, menu: "User Manager", icon: "usermanager.png" },
    { mid: 5, menu: "My Profile", icon: "myprofile.png" }
];

const defaultMenus = [
    ...defaultSideMenus,
    { mid: 6, menu: "Role Manager", icon: "dashboard.png" }
];

function getMenuScreen(menu){
    if(menu === "Role Manager" || menu === "Roles")
        return "Roles";
    return menu;
}

function normalizeMenus(menus){
    if(!Array.isArray(menus))
        return [];

    return menus
        .map((menu)=>({
            mid: menu.mid,
            menu: menu.menu || menu.menuname,
            icon: menu.icon || "dashboard.png"
        }))
        .filter((menu)=>menu.mid && menu.menu);
}

function mergeMenus(existingMenus, newMenus){
    const menuMap = new Map(existingMenus.map((menu)=>[Number(menu.mid), menu]));
    newMenus.forEach((menu)=>menuMap.set(Number(menu.mid), {...menuMap.get(Number(menu.mid)), ...menu}));
    return Array.from(menuMap.values());
}

function getSavedSignupProfile(){
    try{
        return JSON.parse(localStorage.getItem("signupProfile") || "{}");
    }catch{
        return {};
    }
}

const Home = () => {
    const [fullname, setFullname] = useState("");
    const [isProgress, setIsProgress] = useState("");
    const [activeMenu, setActiveMenu] = useState("Roles");
    const [users, setUsers] = useState([]);
    const [usersMessage, setUsersMessage] = useState("");
    const [roleName, setRoleName] = useState("");
    const [menuName, setMenuName] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedMenus, setSelectedMenus] = useState([]);
    const [progressMode, setProgressMode] = useState("spinner");
    const [sideMenus, setSideMenus] = useState(defaultSideMenus);
    const [roleOptions, setRoleOptions] = useState(defaultRoles);
    const [menuOptions, setMenuOptions] = useState(defaultMenus);
    const [profileData, setProfileData] = useState({
        fullname: "",
        email: "",
        phone: ""
    });
    const [profileForm, setProfileForm] = useState({
        fullname: "",
        email: "",
        phone: ""
    });
    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const loadUinfo = useCallback((res)=>{
        setIsProgress(false);
        if(res.code != 200)
            return;
        setFullname(res.fullname);
        setProfileData((prev)=>({
            ...prev,
            fullname: res.fullname || prev.fullname,
            email: res.email || prev.email,
            phone: res.phone || prev.phone
        }));
        setProfileForm((prev)=>({
            ...prev,
            fullname: res.fullname || prev.fullname,
            email: res.email || prev.email,
            phone: res.phone || prev.phone
        }));

        const menus = normalizeMenus(res.menulist);
        if(menus.length > 0){
            setSideMenus(menus);
            setMenuOptions((prev)=>mergeMenus(prev, menus));

            setActiveMenu((currentActive)=>{
                const activeExists = menus.some((menu)=>getMenuScreen(menu.menu) === currentActive);
                return activeExists ? currentActive : getMenuScreen(menus[0].menu);
            });
        }
    }, []);

    const loadRoles = useCallback((res)=>{
        const roles = normalizeRoles(Array.isArray(res) ? res : res.roles || res.rolelist || res.data);
        if(roles.length > 0)
            setRoleOptions((prev)=>mergeRoles(prev, roles));
    }, []);

    const loadMenus = useCallback((res)=>{
        const menus = normalizeMenus(Array.isArray(res) ? res : res.menus || res.menulist || res.data);
        if(menus.length > 0)
            setMenuOptions((prev)=>mergeMenus(prev, menus));
    }, []);

    const loadUsers = useCallback((res)=>{
        setIsProgress(false);
        if(res.code && res.code !== 200){
            setUsers([]);
            setUsersMessage(res.message || "Unable to load users");
            return;
        }

        const userList = Array.isArray(res) ? res : res.users || res.data || [];
        setUsers(userList.map((user)=>({
            id: user.id,
            fullname: user.fullname || "",
            phone: user.phone || "",
            email: user.email || "",
            role: Number(user.role || 0),
            status: Number(user.status || 0)
        })));
        setUsersMessage(userList.length === 0 ? "No users found in the database." : "");
    }, []);

    useEffect(()=>{
        const token = localStorage.getItem("token");
        if(!token)
            logout();
        else{
            Promise.resolve().then(() => {
                const payload = getJwtPayload(token);
                const savedSignupProfile = getSavedSignupProfile();
                const email = payload.username || payload.email || localStorage.getItem("loginEmail") || savedSignupProfile.email || "";
                const nextProfile = {
                    fullname: savedSignupProfile.email === email ? savedSignupProfile.fullname || "" : "",
                    email,
                    phone: savedSignupProfile.email === email ? savedSignupProfile.phone || "" : ""
                };
                setProfileData(nextProfile);
                setProfileForm(nextProfile);
                setIsProgress(true);
                callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, token);
                callApi("GET", apibaseurl + "/roles", null, null, loadRoles, token);
                callApi("GET", apibaseurl + "/menus", null, null, loadMenus, token);
            });
        }
    }, [loadMenus, loadRoles, loadUinfo]);

    useEffect(()=>{
        if(activeMenu === "User Manager")
            callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, localStorage.getItem("token") || "");
    }, [activeMenu, loadUsers]);

    function getToken(){
        return localStorage.getItem("token") || "";
    }

    function logout(){
        localStorage.clear();
        window.location.replace("/");
    }

    function getRoleLabel(roleId){
        return roleOptions.find((role)=>Number(role.role) === Number(roleId))?.rolename || `Role ${roleId || "-"}`;
    }

    function loadUserManager(){
        setIsProgress(true);
        setUsersMessage("");
        callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, getToken());
    }

    function addRole(){
        const trimmedRoleName = roleName.trim();
        if(trimmedRoleName === ""){
            alert("Enter role name");
            return;
        }
        if(roleOptions.some((role)=>normalizeRoleName(role.rolename) === normalizeRoleName(trimmedRoleName))){
            alert(`${trimmedRoleName} role already exists`);
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/roles", {rolename: trimmedRoleName}, null, addRoleResponse, getToken());
    }

    function addRoleResponse(res){
        setIsProgress(false);
        if(res.code === 200 || res.role){
            const newRole = normalizeRoles([{...res, rolename: res.rolename || roleName.trim()}])[0];
            if(newRole?.role){
                if(roleOptions.some((role)=>normalizeRoleName(role.rolename) === normalizeRoleName(newRole.rolename))){
                    alert(`${newRole.rolename} role already exists`);
                    return;
                }
                setRoleOptions((prev)=>mergeRoles(prev, [newRole]));
                setSelectedRole(String(newRole.role));
            }
            alert(res.message || "Role added successfully");
            setRoleName("");
        }else{
            alert(res.message || "Role could not be added");
        }
    }

    function removeRole(){
        const roleFromName = roleOptions.find((role)=>role.rolename.toLowerCase() === roleName.trim().toLowerCase());
        const roleToDelete = roleFromName?.role || Number(selectedRole);

        if(!roleToDelete){
            alert("Enter a role name or select a role to remove");
            return;
        }
        if(defaultRoles.some((role)=>Number(role.role) === Number(roleToDelete))){
            alert("Default roles cannot be removed");
            return;
        }
        if(!confirm("Remove this role and its menu mappings from the database?"))
            return;

        setIsProgress(true);
        callApi("DELETE", apibaseurl + "/roles", {role: Number(roleToDelete)}, null, removeRoleResponse, getToken());
    }

    function removeRoleResponse(res){
        setIsProgress(false);
        alert(res.message || "Role removed successfully");
        if(res.code === 200){
            const removedRole = Number(res.role || selectedRole || roleOptions.find((role)=>role.rolename.toLowerCase() === roleName.trim().toLowerCase())?.role);
            setRoleOptions((prev)=>prev.filter((role)=>Number(role.role) !== removedRole));
            setSelectedRole("");
            setRoleName("");
        }
    }

    function addMenu(){
        if(menuName.trim() === ""){
            alert("Enter menu name");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/menus", {menuname: menuName.trim()}, null, addMenuResponse, getToken());
    }

    function addMenuResponse(res){
        setIsProgress(false);
        alert(res.message || "Menu added successfully");
        if(res.code === 200 || res.mid){
            const newMenu = { mid: Number(res.mid), menu: menuName.trim(), icon: "dashboard.png" };
            if(newMenu.mid){
                setMenuOptions((prev)=>mergeMenus(prev, [newMenu]));
                setSideMenus((prev)=>mergeMenus(prev, [newMenu]));
            }
            setMenuName("");
        }
    }

    function removeMenu(){
        const menuFromName = menuOptions.find((menu)=>menu.menu.toLowerCase() === menuName.trim().toLowerCase());
        const menuIds = menuFromName?.mid ? [Number(menuFromName.mid)] : selectedMenus;

        if(menuIds.length === 0){
            alert("Enter a menu name or select menu checkboxes to remove");
            return;
        }
        if(menuIds.some((mid)=>defaultMenus.some((menu)=>Number(menu.mid) === Number(mid)))){
            alert("Default menus cannot be removed");
            return;
        }
        if(!confirm("Remove selected menu data and related role mappings from the database?"))
            return;

        setIsProgress(true);
        callApi("DELETE", apibaseurl + "/menus", {menuIds: menuIds.map(Number)}, null, removeMenuResponse, getToken());
    }

    function removeMenuResponse(res){
        setIsProgress(false);
        alert(res.message || "Menu removed successfully");
        if(res.code === 200){
            const removedMenuIds = Array.isArray(res.menuIds) ? res.menuIds.map(Number) : selectedMenus.map(Number);
            setMenuOptions((prev)=>prev.filter((menu)=>!removedMenuIds.includes(Number(menu.mid))));
            setSideMenus((prev)=>prev.filter((menu)=>!removedMenuIds.includes(Number(menu.mid))));
            setSelectedMenus([]);
            setMenuName("");
        }
    }

    function handleMenuSelection(mid){
        setSelectedMenus((prev)=> prev.includes(mid) ? prev.filter((m)=>m !== mid) : [...prev, mid]);
    }

    function mapRoleMenus(){
        if(selectedRole === ""){
            alert("Select role");
            return;
        }
        if(selectedMenus.length === 0){
            alert("Select at least one menu");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/role-mappings", {role: Number(selectedRole), menuIds: selectedMenus}, null, mapRoleMenusResponse, getToken());
    }

    function mapRoleMenusResponse(res){
        setIsProgress(false);
        alert(res.message || "Role menu mapping saved successfully");
        if(res.code === 200 || Array.isArray(res)){
            setSelectedRole("");
            setSelectedMenus([]);
        }
    }

    function handlePasswordInput(e){
        const {name, value} = e.target;
        setPasswordData({...passwordData, [name]: value});
    }

    function handleProfileInput(e){
        const {name, value} = e.target;
        setProfileForm({...profileForm, [name]: value});
    }

    function saveProfileDetails(){
        if(profileForm.fullname.trim() === "" || profileForm.email.trim() === ""){
            alert("Full name and email are required");
            return;
        }

        const updatedProfile = {
            fullname: profileForm.fullname.trim(),
            email: profileForm.email.trim(),
            phone: profileForm.phone.trim()
        };
        setProfileData(updatedProfile);
        setFullname(updatedProfile.fullname);
        localStorage.setItem("loginEmail", updatedProfile.email);
        localStorage.setItem("signupProfile", JSON.stringify(updatedProfile));
        alert("Profile details updated");
    }

    function changePassword(){
        if(passwordData.currentPassword.trim() === "" || passwordData.newPassword.trim() === "" || passwordData.confirmPassword.trim() === ""){
            alert("Enter all password fields");
            return;
        }
        if(passwordData.newPassword !== passwordData.confirmPassword){
            alert("New password and confirm password must match");
            return;
        }

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/change-password", {
            email: profileData.email,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
        }, null, changePasswordResponse, getToken());
    }

    function changePasswordResponse(res){
        setIsProgress(false);
        alert(res.message || "Password changed successfully");
        if(res.code === 200){
            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });
        }
    }

    function previewProgress(mode){
        setProgressMode(mode);
        setIsProgress(true);
        setTimeout(()=>setIsProgress(false), 1300);
    }

    function renderContent(){
        switch(activeMenu){
            case "Dashboard":
                return (
                    <div className='dashboard-panel'>
                        <div className='dashboard-hero'>
                            <div>
                                <label>AI Control Center</label>
                                <h2>Dashboard</h2>
                            </div>
                            <div className='system-pulse'>
                                <span></span>
                                Live Sync
                            </div>
                        </div>
                        <div className='analytics-grid'>
                            <div className='analytics-card'>
                                <label>Active Roles</label>
                                <span>{roleOptions.length}</span>
                                <div className='mini-chart'>
                                    <i></i><i></i><i></i><i></i><i></i><i></i>
                                </div>
                            </div>
                            <div className='analytics-card violet-card'>
                                <label>Menu Nodes</label>
                                <span>{menuOptions.length}</span>
                                <div className='spark-line'></div>
                            </div>
                            <div className='analytics-card magenta-card'>
                                <label>Mapped Selection</label>
                                <span>{selectedMenus.length}</span>
                                <div className='status-ring'><b>{Math.min(selectedMenus.length * 18, 99)}%</b></div>
                            </div>
                        </div>
                        <div className='dashboard-widgets'>
                            <div className='widget-card wide-widget'>
                                <div className='widget-header'>
                                    <label>Access Flow</label>
                                    <span>Neural traffic</span>
                                </div>
                                <div className='wave-chart'>
                                    <i></i><i></i><i></i><i></i>
                                </div>
                            </div>
                            <div className='widget-card activity-widget'>
                                <div className='widget-header'>
                                    <label>Activity Matrix</label>
                                    <span>Secure</span>
                                </div>
                                <div className='activity-list'>
                                    <p><b></b>Role database linked</p>
                                    <p><b></b>Menu mapping online</p>
                                    <p><b></b>JWT channel active</p>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case "My Task":
                return (
                   
                        <h2>My Task</h2>
                        
                );
            case "Task Manager":
                return (
                  
                        <h2>Task Manager</h2>
                        
                            
                );
            case "User Manager":
                return (
                    <div className='users-content'>
                        <div className='users-header'>
                            <div>
                                <label>Administration</label>
                                <h2>User Manager</h2>
                            </div>
                            <button onClick={()=>loadUserManager()}>Refresh</button>
                        </div>
                        {usersMessage && <div className='empty-state'>{usersMessage}</div>}
                        <div className='users-table-wrap'>
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Full Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user)=>(
                                        <tr key={user.id || user.email}>
                                            <td>{user.id}</td>
                                            <td>{user.fullname || "-"}</td>
                                            <td>{user.email || "-"}</td>
                                            <td>{user.phone || "-"}</td>
                                            <td>{getRoleLabel(user.role)}</td>
                                            <td><span className={user.status === 1 ? "status-pill active-status" : "status-pill"}>{user.status === 1 ? "Active" : "Inactive"}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case "My Profile":
                return (
                    <div className='profile-content'>
                        <div className='profile-card'>
                            <div className='profile-avatar'>
                                <img src={imgurl + "user.png"} alt='' />
                            </div>
                            <div className='profile-details'>
                                <label>My Profile</label>
                                <h2>{profileData.fullname || fullname || "User"}</h2>
                                <p>{profileData.email || "Email not available"}</p>
                                <p>{profileData.phone || "Phone not added"}</p>
                            </div>
                        </div>
                        <div className='profile-edit-card'>
                            <label>Edit Profile Details</label>
                            <div className='profile-edit-grid'>
                                <input type='text' name='fullname' placeholder='Full name' value={profileForm.fullname} onChange={(e)=>handleProfileInput(e)} />
                                <input type='text' name='email' placeholder='Email address' value={profileForm.email} onChange={(e)=>handleProfileInput(e)} />
                                <input type='text' name='phone' placeholder='Mobile number' value={profileForm.phone} onChange={(e)=>handleProfileInput(e)} />
                                <button onClick={()=>saveProfileDetails()}>Save Profile</button>
                            </div>
                        </div>
                        <div className='password-card'>
                            <label>Change Password</label>
                            <div className='password-grid'>
                                <input type='password' name='currentPassword' placeholder='Current password' value={passwordData.currentPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <input type='password' name='newPassword' placeholder='New password' value={passwordData.newPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <input type='password' name='confirmPassword' placeholder='Confirm password' value={passwordData.confirmPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <button onClick={()=>changePassword()}>Update Password</button>
                            </div>
                        </div>
                    </div>
                );
            case "Roles":
                return (
                    <div className='roles-content'>
                        <label>Content</label>
                        <div className='roles-box add-role-box'>
                            <label>Roles</label>
                            <input type='text' placeholder='Enter role name' value={roleName} onChange={(e)=>setRoleName(e.target.value)} />
                            <div className='action-buttons'>
                                <button onClick={()=>addRole()}>Add Role</button>
                                <button className='danger-button' onClick={()=>removeRole()}>Remove Role</button>
                            </div>
                        </div>
                        <label>Menu</label>
                        <div className='roles-box add-menu-box'>
                            <label>Menu</label>
                            <input type='text' placeholder='Enter menu name' value={menuName} onChange={(e)=>setMenuName(e.target.value)} />
                            <div className='action-buttons'>
                                <button onClick={()=>addMenu()}>Add Menu</button>
                                <button className='danger-button' onClick={()=>removeMenu()}>Remove Menu</button>
                            </div>
                        </div>
                        <label>Progress</label>
                        <div className='roles-box progress-box'>
                            <label>Progress Bar</label>
                            <div className='progress-actions'>
                                <button className={progressMode === "spinner" ? "active-progress" : ""} onClick={()=>previewProgress("spinner")}>Spinner</button>
                                <button className={progressMode === "line-mode" ? "active-progress" : ""} onClick={()=>previewProgress("line-mode")}>Line</button>
                                <button className={progressMode === "dots-mode" ? "active-progress" : ""} onClick={()=>previewProgress("dots-mode")}>Dots</button>
                            </div>
                        </div>
                        <label>Menu</label>
                        <div className='roles-box map-box'>
                            <div className='map-left'>
                                <label>Map Menu with Roles</label>
                                <select value={selectedRole} onChange={(e)=>setSelectedRole(e.target.value)}>
                                    <option value=''>Select Role</option>
                                    {roleOptions.map((role)=>(
                                        <option key={role.role} value={role.role}>{role.rolename}</option>
                                    ))}
                                </select>
                            </div>
                            <div className='map-right'>
                                {menuOptions.map((menu)=>(
                                    <label key={menu.mid}><input type='checkbox' checked={selectedMenus.includes(menu.mid)} onChange={()=>handleMenuSelection(menu.mid)} /> <span>{menu.menu}</span></label>
                                ))}
                                <button onClick={()=>mapRoleMenus()}>Add</button>
                            </div>
                        </div>
                    </div>
                );
            default:
                return <div className='page-section'><h2>{activeMenu}</h2></div>;
        }
    }

    return (
        <div className='home'>
            <div className='home-header'>
                <img src="/logo.png" alt='' />
                <div className='info'>
                    {fullname}
                    <img src="/shutdown.png" alt='' onClick={()=>logout()} />
                </div>
            </div>
            <div className='home-workspace'>
                <div className='home-menus'>
                    <ul>
                        {sideMenus.map((m)=>(
                            <li key={m.mid || m.menu} className={activeMenu === getMenuScreen(m.menu) ? 'active' : ''} onClick={()=>setActiveMenu(getMenuScreen(m.menu))}><img src={imgurl + (m.icon || "dashboard.png")} alt='' />{m.menu}</li>
                        ))}
                    </ul>
                    {!sideMenus.some((menu)=>getMenuScreen(menu.menu) === "Roles") && (
                        <div className={activeMenu === "Roles" ? 'role-menu-label active-role' : 'role-menu-label'} onClick={()=>setActiveMenu("Roles")}>Roles</div>
                    )}
                </div>
                <div className='home-content'>{renderContent()}</div>
            </div>
            <div className='home-footer'>Copyright @ 2026. All rights reserved.</div>

            <ProgressBar isProgress={isProgress} mode={progressMode}/>
        </div>
    );
}

export default Home;
