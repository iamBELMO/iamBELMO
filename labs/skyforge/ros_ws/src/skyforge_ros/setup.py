from setuptools import setup
from glob import glob
setup(name='skyforge_ros', version='1.0.0', packages=['skyforge_ros'],
      data_files=[('share/ament_index/resource_index/packages',['resource/skyforge_ros']),
                  ('share/skyforge_ros',['package.xml']),
                  ('share/skyforge_ros/launch',glob('launch/*.launch.py'))],
      install_requires=['setuptools'], zip_safe=True,
      maintainer='Mohammad Belal Zaqaibeh', maintainer_email='belmo@example.invalid',
      description='Synthetic relief laboratory ROS interfaces', license='MIT',
      entry_points={'console_scripts':['laboratory = skyforge_ros.nodes:main']})
