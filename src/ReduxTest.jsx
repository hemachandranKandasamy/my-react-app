
import { useSelector, useDispatch } from "react-redux";
import { loginSuccess, logout } from "./store/authSlice";

function ReduxTest() {
  const dispatch = useDispatch();

  const auth = useSelector((state) => state.auth);

  return (
    <div>
      <h2>Redux Authentication Test</h2>

      <p>
        Authenticated: {String(auth.isAuthenticated)}
      </p>

      <button
        onClick={() =>
          dispatch(
            loginSuccess({
              user: {
                name: "Hemachandran K",
                email: "hemachandrankhemahandrank@gmail.com",
              },
              token: "test-token",
            })
          )
        }
      >
        Test Login
      </button>

      <button onClick={() => dispatch(logout())}>
        Test Logout
      </button>
    </div>
  );
}

export default ReduxTest;
