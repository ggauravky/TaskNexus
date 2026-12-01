import { USER_ROLES } from "../../utils/constants";

const roles = [
  { value: USER_ROLES.CLIENT, name: "Client", title: "Manage work", description: "Create tasks, collaborate with freelancers, and review delivery." },
  { value: USER_ROLES.FREELANCER, name: "Freelancer", title: "Build and deliver", description: "Discover work, collaborate on projects, and demonstrate your skills." },
];

export default function RoleSelector() {
  return (
    <fieldset className="nexus-auth-roles">
      <legend>Account role</legend>
      <div className="nexus-auth-pair">
        {roles.map(({ value, name, title, description }) => (
          <label key={value} className="nexus-auth-role">
            <input type="radio" name="role" value={value} defaultChecked={value === USER_ROLES.CLIENT} required />
            <span className="nexus-auth-role-name">{name}</span>
            <strong>{title}</strong>
            <span className="nexus-auth-role-description">{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
