import React from 'react';
import PropTypes from 'prop-types';
import Box from '@material-ui/core/Box';

const LessonGrid = ({ children }) => {
  return <Box className="academy-lesson-grid">{children}</Box>;
};

LessonGrid.propTypes = {
  children: PropTypes.node,
  mode: PropTypes.oneOf(['default', 'navigation', 'button']),
};

LessonGrid.defaultProps = {
  mode: 'default',
};

export default LessonGrid;
